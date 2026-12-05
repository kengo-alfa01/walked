"""ODbL candidate layer & release-preflight prototype. Never writes game data.
A generated standalone OSM derivative extract is ODbL, but file separation alone
does NOT settle share-alike obligations of the eventual combined data product."""
import json,hashlib,math,pathlib,re,datetime,unittest,copy,sys
ROOT=pathlib.Path(__file__).parent
ATTR="© OpenStreetMap contributors"
COPYRIGHT="https://www.openstreetmap.org/copyright"
LICENSE="ODbL-1.0"
LICENSE_URL="https://opendatacommons.org/licenses/odbl/1-0/"
KINDS={"mapped_node","polygon_interior_representative"}
def require(ok,msg):
    if not ok:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(obj):return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode("utf-8")
def valid_point(lat,lon):return all(isinstance(v,(float,int)) and not isinstance(v,bool) and math.isfinite(v) for v in (lat,lon)) and 20<=lat<=46 and 122<=lon<=154
def timestamp(v):
    if not isinstance(v,str):return False
    try:return datetime.datetime.fromisoformat(v.replace("Z","+00:00")).tzinfo is not None
    except ValueError:return False
def make_layer(result,source_sha):
    require(result.get("approved") is False,"not an unapproved research input")
    require(result.get("license")==LICENSE and result.get("license_url")==LICENSE_URL and result.get("attribution")==ATTR,"missing ODbL evidence")
    require(re.fullmatch(r"[a-f0-9]{64}",source_sha) is not None,"source SHA required")
    records={}
    for batch in result["results"]:
        require(batch.get("approved") is False,"nonresearch batch")
        cs=batch["candidates"]
        if batch.get("status")!="research_candidates":
            require(not cs,"failure/nonmatch batch contains candidate")
            continue
        base=batch.get("timestamp_osm_base")
        require(timestamp(base),"OSM source timestamp missing")
        require(re.fullmatch(r"[a-f0-9]{64}",batch.get("sha256","")) is not None,"source response hash missing")
        for c in cs:
            require(c.get("approved") is False and c.get("license")==LICENSE,"candidate approval/license mismatch")
            typ=c.get("osm_type");oid=c.get("osm_id");kind=c.get("point_kind")
            require(typ in {"node","way","relation"} and type(oid) is int and oid>0,"invalid OSM identifier")
            require(c.get("source_url")==f"https://www.openstreetmap.org/{typ}/{oid}","object URL mismatch")
            require(kind in KINDS and ((typ=="node")== (kind=="mapped_node")),"invalid geometry provenance")
            require(valid_point(c.get("latitude"),c.get("longitude")),"invalid coordinates")
            name=c.get("name")
            require(isinstance(name,str) and 0<len(name)<=300,"missing public feature name")
            # Strict allowlist, no game site IDs, narrative, user data, address,
            # private owner, acquisition history or editor identities in ODbL data.
            row={"osm_type":typ,"osm_id":oid,"name":name,"latitude":c["latitude"],"longitude":c["longitude"],"point_kind":kind,"source_url":c["source_url"],"snapshot_utc":base,"response_sha256":batch["sha256"]}
            key=f"{typ}/{oid}"
            if key in records:require(records[key]==row,"conflicting object records; resolve before publishing")
            records[key]=row
    return {"schema":"NihonKenfuroku-OSM-research-layer-v1","status":"RESEARCH_ONLY_NOT_FOR_GAME","approved":False,"attribution":ATTR,"copyright_url":COPYRIGHT,"license":LICENSE,"license_url":LICENSE_URL,"source_result_sha256":source_sha,"records":[records[k] for k in sorted(records)],"note":"OSM-derived candidate data under ODbL. Separate research extract, not an approved position or a determination that a mixed geographic database is license-compatible."}
def review_preflight(layer,plan):
    # Merely a checklist for C/γ; true is NOT approval or a rights determination.
    # Current research layer is NEVER eligible as a direct runtime input.
    issues=[]
    if layer.get("approved") is not False or layer.get("status")!="RESEARCH_ONLY_NOT_FOR_GAME":issues.append("research_layer_must_remain_separate")
    if plan.get("runtime_source")=="research_layer":issues.append("raw_candidates_in_runtime_forbidden")
    if plan.get("layer_sha256")!=sha(canonical(layer)):issues.append("wrong_layer_revision")
    scope=plan.get("scope_review") or {}
    if scope.get("state")!="confirmed" or not scope.get("evidence_ref"):issues.append("share_alike_scope_unresolved")
    if not scope.get("mixed_geographic_sources_reviewed"):issues.append("mixed_source_compatibility_unverified")
    if not scope.get("independent_content_boundary_reviewed"):issues.append("content_boundary_unverified")
    if plan.get("license")!=LICENSE or plan.get("license_url")!=LICENSE_URL:issues.append("license_notice_missing")
    if plan.get("attribution")!=ATTR or plan.get("copyright_url")!=COPYRIGHT:issues.append("attribution_missing")
    if not (plan.get("machine_readable_distribution") or {}).get("verified_by_release_QA"):issues.append("downloadable_database_unverified")
    if not (plan.get("visible_map_credit") or {}).get("pc_and_iphone_verified"):issues.append("map_credit_unverified")
    if plan.get("game_approval_gate")!="independent_versioned_review_and_user_approval_verified":issues.append("versioned_approval_unverified")
    if plan.get("includes_user_data") is not False:issues.append("user_data_exclusion_unverified")
    return {"preflight_checklist_pass":not issues,"issues":issues,"can_publish":False,"note":"Prototype never grants publication. Verify actual license scope, approved versions, data availability and production UI in separate gates."}
def fixture():
    return {"approved":False,"license":LICENSE,"license_url":LICENSE_URL,"attribution":ATTR,"results":[{"approved":False,"status":"research_candidates","timestamp_osm_base":"2026-12-01T00:00:00Z","sha256":"b"*64,"candidates":[{"osm_type":"way","osm_id":1,"name":"TEST ONLY","latitude":35.0,"longitude":139.0,"point_kind":"polygon_interior_representative","approved":False,"license":LICENSE,"source_url":"https://www.openstreetmap.org/way/1","person_story":"private narrative test","user_history":"synthetic history","siteId":"SYNTHETIC"}]}]}
class Checks(unittest.TestCase):
    def test_layer_allowlist(self):
        l=make_layer(fixture(),"a"*64)
        self.assertEqual(len(l["records"]),1)
        self.assertFalse(l["approved"]);self.assertEqual(l["license"],LICENSE)
        self.assertEqual(set(l["records"][0]),{"osm_type","osm_id","name","latitude","longitude","point_kind","source_url","snapshot_utc","response_sha256"})
    def test_candidate_approved_rejected(self):
        f=fixture();f["results"][0]["candidates"][0]["approved"]=True
        with self.assertRaises(ValueError):make_layer(f,"a"*64)
    def test_wrong_license_rejected(self):
        f=fixture();f["license"]="CC0"
        with self.assertRaises(ValueError):make_layer(f,"a"*64)
    def test_missing_snapshot_rejected(self):
        f=fixture();f["results"][0]["timestamp_osm_base"]=None
        with self.assertRaises(ValueError):make_layer(f,"a"*64)
    def test_invalid_coordinate_rejected(self):
        f=fixture();f["results"][0]["candidates"][0]["latitude"]=float("nan")
        with self.assertRaises(ValueError):make_layer(f,"a"*64)
    def test_url_mismatch_rejected(self):
        f=fixture();f["results"][0]["candidates"][0]["source_url"]="https://www.openstreetmap.org/way/2"
        with self.assertRaises(ValueError):make_layer(f,"a"*64)
    def test_bounding_center_rejected(self):
        f=fixture();f["results"][0]["candidates"][0]["point_kind"]="bounding_box_center"
        with self.assertRaises(ValueError):make_layer(f,"a"*64)
    def test_duplicate_identical_collapses(self):
        f=fixture();f["results"][0]["candidates"]*=2
        self.assertEqual(len(make_layer(f,"a"*64)["records"]),1)
    def test_duplicate_conflict_rejected(self):
        f=fixture();c=copy.deepcopy(f["results"][0]["candidates"][0]);c["latitude"]=35.1;f["results"][0]["candidates"].append(c)
        with self.assertRaises(ValueError):make_layer(f,"a"*64)
    def test_failed_batch_cannot_publish_candidates(self):
        f=fixture();f["results"][0]["status"]="lookup_failure"
        with self.assertRaises(ValueError):make_layer(f,"a"*64)
    def test_empty_plan_fail_closed(self):
        l=make_layer(fixture(),"a"*64);p=review_preflight(l,{})
        self.assertFalse(p["can_publish"]);self.assertFalse(p["preflight_checklist_pass"]);self.assertGreater(len(p["issues"]),5)
    def test_mock_complete_checklist_does_not_approve(self):
        l=make_layer(fixture(),"a"*64)
        p={"runtime_source":"independently_approved_release","layer_sha256":sha(canonical(l)),"scope_review":{"state":"confirmed","evidence_ref":"SYNTHETIC-ONLY","mixed_geographic_sources_reviewed":True,"independent_content_boundary_reviewed":True},"license":LICENSE,"license_url":LICENSE_URL,"attribution":ATTR,"copyright_url":COPYRIGHT,"machine_readable_distribution":{"verified_by_release_QA":True},"visible_map_credit":{"pc_and_iphone_verified":True},"game_approval_gate":"independent_versioned_review_and_user_approval_verified","includes_user_data":False}
        r=review_preflight(l,p)
        self.assertTrue(r["preflight_checklist_pass"]);self.assertFalse(r["can_publish"])
        p["runtime_source"]="research_layer";self.assertIn("raw_candidates_in_runtime_forbidden",review_preflight(l,p)["issues"])
    def test_missing_scope_even_when_separate(self):
        l=make_layer(fixture(),"a"*64);r=review_preflight(l,{"layer_sha256":sha(canonical(l)),"runtime_source":"separate_file"})
        self.assertIn("share_alike_scope_unresolved",r["issues"])
    def test_wrong_revision(self):
        l=make_layer(fixture(),"a"*64);self.assertIn("wrong_layer_revision",review_preflight(l,{"layer_sha256":"a"*64})["issues"])
def main():
    suite=unittest.defaultTestLoader.loadTestsFromTestCase(Checks)
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    if not result.wasSuccessful():raise SystemExit(1)
    raw=(ROOT/"alternative-results.json").read_bytes()
    l=make_layer(json.loads(raw),sha(raw))
    payload=json.dumps(l,ensure_ascii=False,indent=2)+"\n"
    (ROOT/"odbl-research-layer.json").write_text(payload,encoding="utf-8")
    preflight=review_preflight(l,{"layer_sha256":sha(canonical(l)),"runtime_source":"research_layer","license":LICENSE,"license_url":LICENSE_URL,"attribution":ATTR,"copyright_url":COPYRIGHT,"includes_user_data":False})
    report={"trial":"ODBL-PREFLIGHT-20261205-v1","test_count":result.testsRun,"test_pass":result.wasSuccessful(),"layer_records":len(l["records"]),"layer_file_sha256":sha(payload.encode("utf-8")),"layer_canonical_sha256":sha(canonical(l)),"source_result_sha256":sha(raw),"release_gate":preflight,"approved":False,"production_changes":False}
    (ROOT/"odbl-preflight-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False))
if __name__=="__main__":main()
