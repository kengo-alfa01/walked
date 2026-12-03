"""Filesystem regression tests, no dictionary, no external address service."""
import pathlib, sys, tempfile, unittest, json, unittest.mock
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
import queue_worker as q
import dictionary as d
class QueueTest(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.root=pathlib.Path(self.temp.name)
        self.patches=[unittest.mock.patch.object(q,"ROOT",self.root),unittest.mock.patch.object(q,"REQUESTS",self.root/"requests"),unittest.mock.patch.object(q,"RESULTS",self.root/"results")]
        for x in self.patches:x.start()
        q.REQUESTS.mkdir();q.RESULTS.mkdir()
        self.id="GEO-UNIT-1"
        self.req={"request_id":self.id,"department":"sengoku","role":"A","site_id":"synthetic","site_version":"v1","address":"公開施設の模擬住所","municipality_code":"13106","expected_pref":"東京都","expected_city":"台東区","source_url":"https://example.org/","public_address_confirmed":True}
        self.rp=q.REQUESTS/(self.id+".json")
        self.dst=q.RESULTS/(self.id+".json")
        d.save(self.rp,self.req)
    def tearDown(self):
        for p in reversed(self.patches):p.stop()
        self.temp.cleanup()
    def result(self,status,run="run-1"):
        out=q.stamp(self.id,q.sha(self.req));out.update(status=status,run_id=run)
        return out
    def test_new_request_is_pending(self):
        p,c=q.pending();self.assertEqual(len(p),1);self.assertEqual(c,[])
    def test_terminal_result_is_not_reprocessed(self):
        q.write_result(self.dst,self.result("research_reference_only"))
        self.assertEqual(q.pending(),([],[]))
    def test_modified_id_is_conflict_and_result_preserved(self):
        old=self.result("rejected");q.write_result(self.dst,old)
        d.save(self.rp,{**self.req,"site_version":"v2"})
        p,c=q.pending();self.assertFalse(p);self.assertEqual(len(c),1)
        self.assertEqual(json.loads(self.dst.read_text()),old)
    def test_retryable_failure_pending_and_history_preserved(self):
        old=self.result("infrastructure_failure");q.write_result(self.dst,old)
        self.assertEqual(len(q.pending()[0]),1)
        final=self.result("research_reference_only","run-2");q.write_result(self.dst,final)
        hist=self.root/"attempts"/self.id/"run-1.json"
        self.assertEqual(json.loads(hist.read_text()),old)
        self.assertEqual(json.loads(self.dst.read_text()),final)
        self.assertEqual(q.pending(),([],[]))
    def test_terminal_overwrite_refused(self):
        q.write_result(self.dst,self.result("rejected"))
        with self.assertRaises(RuntimeError):q.write_result(self.dst,self.result("research_reference_only"))
    def test_nonpublic_rejected_by_validation(self):
        self.assertIsNotNone(q.validate({**self.req,"public_address_confirmed":False},self.id))
    def test_invalid_role_and_code_rejected(self):
        self.assertIsNotNone(q.validate({**self.req,"role":"alpha"},self.id))
        self.assertIsNotNone(q.validate({**self.req,"municipality_code":"131067"},self.id))
    def test_malformed_json_stays_pending_for_rejection(self):
        self.rp.write_text("not json");p,c=q.pending()
        self.assertEqual(len(p),1);self.assertIsNone(p[0][1]);self.assertIsNotNone(q.validate(p[0][1],self.id))
    def test_multiple_departments_pending_without_shared_id_collision(self):
        for i,dept,role in [(2,"bakumatsu","alpha"),(3,"region","N")]:
            stem="GEO-UNIT-"+str(i);d.save(q.REQUESTS/(stem+".json"),{**self.req,"request_id":stem,"department":dept,"role":role})
        p,c=q.pending();self.assertEqual(len(p),3);self.assertEqual(c,[])
    def mode(self,required,matched,pairs):
        return (required,{"matched":matched,"candidates":[p[0] for p in pairs]},pairs)
    def candidate(self,ident=1,level=7,x=139.77,y=35.72,code="13106",original_x=None):
        c={"id":ident,"level":level,"x":x,"y":y,"fullname":["東京都","台東区","谷中","七丁目","2番"]}
        o={"level":level,"x":x if original_x is None else original_x,"y":y,"city_code":code,"priority":3,"dataset":{"title":"test"}}
        return c,o
    def test_two_pass_preserves_missing_detail(self):
        a={**self.req,"address":"東京都台東区谷中7-2-1"}
        invalid=self.candidate(2,8,original_x=999)
        valid=self.candidate(1,7)
        out=q.choose(a,[self.mode(False,a["address"],[invalid]),self.mode(True,"東京都台東区谷中7-2",[valid])])
        self.assertEqual(out["status"],"research_reference_only")
        self.assertTrue(out["coordinate_match_shorter_than_text"])
        self.assertEqual(out["unmatched_address"],"-1")
        self.assertEqual(out["text_match_unmatched_address"],"")
    def test_two_pass_distinct_valid_candidates_rejected(self):
        a={**self.req,"address":"東京都台東区谷中7-2"}
        out=q.choose(a,[self.mode(False,a["address"],[self.candidate(1),self.candidate(2,x=139.78)]),self.mode(True,a["address"],[self.candidate(1)])])
        self.assertEqual(out["failure_reason"],"multiple_distinct_best_verified_candidates")
        self.assertNotIn("latitude",out)
    def test_two_pass_identical_node_deduplicates(self):
        a={**self.req,"address":"東京都台東区谷中7-2"}
        x=self.candidate()
        out=q.choose(a,[self.mode(False,a["address"],[x]),self.mode(True,a["address"],[x])])
        self.assertEqual(out["status"],"research_reference_only")
        self.assertEqual(out["candidate_count"],1)
    def test_two_pass_no_dummy_coordinate(self):
        a={**self.req,"address":"東京都台東区谷中7-2"}
        x=self.candidate(original_x=139.76)
        out=q.choose(a,[self.mode(False,a["address"],[x]),self.mode(True,a["address"],[x])])
        self.assertEqual(out["status"],"rejected")
        self.assertEqual(out["search_attempts"][1]["candidate_checks"][0]["reason"],"returned_coordinate_differs_from_original_record")
    def test_two_pass_empty_match_is_rejected(self):
        x=self.candidate()
        out=q.choose(self.req,[self.mode(False,"",[x]),self.mode(True,"",[x])])
        self.assertEqual(out["status"],"rejected")
        self.assertNotIn("longitude",out)
    def test_recorded_conflict_is_not_requeued(self):
        old=self.result("rejected");q.write_result(self.dst,old)
        changed={**self.req,"site_version":"v2"}
        d.save(self.rp,changed)
        h=q.sha(changed)
        self.assertEqual(len(q.pending()[1]),1)
        d.save(self.root/"conflicts"/self.id/(h+".json"),{"request_sha256":h,"existing_request_sha256":old["request_sha256"]})
        self.assertEqual(q.pending(),([],[]))
        self.assertEqual(json.loads(self.dst.read_text()),old)
    def test_quality_gate(self):q.selftest()
if __name__=="__main__":unittest.main(verbosity=2)
