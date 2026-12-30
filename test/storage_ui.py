from playwright.sync_api import sync_playwright, expect
import os
user=dict(id=1,firstName="CI",lastName="Admin",email="ci@example.test",phone="000",username="ci-admin",roleId=111,roleCode="ADMIN",roleLabel="Admin",permissions=dict(read=True,write=True,update=True,delete=True))
logged_in=False
catalog=[dict(code="TEST-A",description="Test A",color="#2F855A",wasteGroup="Gruppo A"),dict(code="TEST-B",description="Test B",color="#D49A2B",wasteGroup="Gruppo B")]
rules=[]
bags=[dict(id=1,code="SAC-001",description="Test A",eerCode="TEST-A",color="#2F855A",positionX=0,positionY=0,positionZ=1),dict(id=2,code="SAC-002",description="Test B",eerCode="TEST-B",color="#D49A2B",positionX=0,positionY=0,positionZ=2)]
requests=[]
registration_roles=[dict(id=111,label="Admin"),dict(id=112,label="Produttore / Impresa"),dict(id=113,label="Operatore / Facchino"),dict(id=114,label="Chimico / Laboratorio"),dict(id=115,label="Trasportatore"),dict(id=116,label="Discarica")]
pending_requests=[dict(id=1,firstName="CI",lastName="Da rifiutare",email="reject@example.test",phone="1234567",username="ci-reject",roleId=115,roleLabel="Trasportatore",createdAt="2026-12-30T12:00:00Z")]
map_data=dict(id=1,name="Area di prova",location="Magazzino test",customer="Cliente test",responsible="Responsabile test",status="ACTIVE",practiceId=None)
def state(): return dict(grid=dict(cols=10,rows=6),createdAt="2026-12-23T12:00:00Z",images=[],snapshots=[],bags=bags,catalog=catalog,rulesCount=len([r for r in rules if r["active"]]),violations=[],revision="fake-revision",status="ACTIVE")
def handler(route):
    req=route.request; path=req.url.split("/api/")[1]; method=req.method
    requests.append((method,path))
    global logged_in
    if method not in ("GET","HEAD"):
        assert req.headers.get("x-travelwaste-request")=="1"
    if path=="auth/me":
        if not logged_in: return route.fulfill(status=401,json={"message":"Accedi"})
        data=user
    elif path=="auth/login":
        assert req.post_data_json["username"]=="ci-admin"
        logged_in=True
        data=user
    elif path=="registrations/options":
        data=registration_roles
    elif path=="registrations" and method=="POST":
        body=req.post_data_json
        assert body["roleId"]==114 and body["username"]=="ci-applicant"
        assert body["password"]=="ci-register-password" and "active" not in body and "confirmation" not in body
        public_fields={k:v for k,v in body.items() if k!="password"}
        pending_requests.append(dict(public_fields,id=2,roleLabel="Chimico / Laboratorio",createdAt="2026-12-30T12:00:00Z"))
        return route.fulfill(status=202,json={"message":"Richiesta inviata. L’account sarà utilizzabile dopo la conferma dell’amministratore."})
    elif path=="registrations/pending":
        assert logged_in and user["roleCode"]=="ADMIN"
        data=pending_requests
    elif path=="registrations/2/approve" and method=="POST":
        assert logged_in and user["roleCode"]=="ADMIN"
        pending_requests.remove(next(r for r in pending_requests if r["id"]==2))
        data={"ok":True}
    elif path=="registrations/1" and method=="DELETE":
        assert logged_in and user["roleCode"]=="ADMIN"
        pending_requests.remove(next(r for r in pending_requests if r["id"]==1))
        data={"ok":True}
    elif path=="maps/1":
        if method=="PATCH":
            assert req.post_data_json["name"]=="Area aggiornata"
            map_data.update(req.post_data_json)
            data={"ok":True}
        else: data=map_data
    elif path=="maps/1/storage":
        if method=="POST":
            body=req.post_data_json
            if body["action"]=="add":
                assert body["positionZ"]==max([b["positionZ"] for b in bags if b["positionX"]==body["positionX"] and b["positionY"]==body["positionY"]],default=0)+1
                if body["code"]=="BLOCCATO":
                    return route.fulfill(status=409,json={"message":"Posizionamento non consentito","violations":[{"key":"r:test","ruleId":1,"ruleName":"Regola test","severity":"block","bagIds":[2],"message":"Condizione di prova"}]})
                bags.append(dict(id=max([b["id"] for b in bags],default=0)+1,code=body["code"],description=body["description"],eerCode=body["eerCode"],color="#2F855A",positionX=body["positionX"],positionY=body["positionY"],positionZ=body["positionZ"],weightKg=body["weightKg"],notes=body["notes"]))
            elif body["action"]=="edit":
                bag=next(b for b in bags if b["id"]==body["id"])
                bag.update({k:body[k] for k in ("code","description","eerCode","weightKg","notes")})
            elif body["action"]=="move":
                bag=next(b for b in bags if b["id"]==body["id"])
                bag.update({k:body[k] for k in ("positionX","positionY","positionZ")})
            elif body["action"]=="remove":
                bags.remove(next(b for b in bags if b["id"]==body["id"]))
            else: raise AssertionError(body)
        data=state()
    else:
        if path=="storage/config": data=dict(catalog=catalog,rules=rules)
        elif path=="storage/rules" and method=="POST":
            body=req.post_data_json
            assert body["sourceValue"]=="TEST-A" and body["targetValue"]=="TEST-B" and body["kind"]=="group" and body["severity"]=="block" and body["active"]
            rules.append(dict(body,id=1,version=1))
            data=dict(catalog=catalog,rules=rules)
        elif path=="storage/rules/1" and method=="PUT":
            body=req.post_data_json; assert body["version"]==1 and body["kind"]=="same_cell"
            rules[0]=dict(body,id=1,version=2)
            data=dict(catalog=catalog,rules=rules)
        elif path=="storage/rules/1/history": data=[dict(version=2,snapshot=rules[0],changedBy="Test",changedAt="2026-12-23T12:00:00Z")]
        elif path=="storage/audit": data=[]
        else: return route.fulfill(status=404,json={"message":"Unknown test route"})
    route.fulfill(status=200,json=data)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),headless=True,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":1440,"height":1000})
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.route("**/api/**",handler)
    page.goto("http://127.0.0.1:4173/configuration/storage")
    expect(page.get_by_role("heading",name="Accedi a TravelWaste")).to_be_visible()
    page.get_by_role("button",name="Crea account",exact=True).click()
    expect(page.get_by_role("heading",name="Crea account",exact=True)).to_be_visible()
    select=page.get_by_label("Tipologia di utenza *")
    expect(select.locator("option[value='114']")).to_have_count(1)
    expect(select.locator("option[value='111']")).to_have_count(0)
    select.select_option("114")
    page.get_by_label("Nome *",exact=True).fill("CI")
    page.get_by_label("Cognome *",exact=True).fill("Applicant")
    page.get_by_label("Telefono *",exact=True).fill("1234567")
    page.get_by_label("Email *",exact=True).fill("applicant@example.test")
    page.get_by_label("Username *",exact=True).fill("ci-applicant")
    page.get_by_label("Password *",exact=True).fill("ci-register-password")
    page.get_by_label("Conferma password *",exact=True).fill("ci-other-password")
    page.get_by_role("button",name="Invia richiesta").click()
    expect(page.get_by_role("alert")).to_have_text("Le password non coincidono.")
    page.get_by_label("Conferma password *",exact=True).fill("ci-register-password")
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),"Registration mobile overflow"
    if os.environ.get("UI_SCREENSHOTS"): page.screenshot(path="/tmp/ecotrack-registration-mobile.png",full_page=True)
    page.get_by_role("button",name="Invia richiesta").click()
    expect(page.get_by_role("status")).to_contain_text("Richiesta inviata")
    expect(page.get_by_role("heading",name="Accedi a TravelWaste")).to_be_visible()
    page.set_viewport_size({"width":1440,"height":1000})
    page.get_by_label("Username").fill("ci-admin")
    page.get_by_label("Password").fill("ci-test-password-2026")
    page.get_by_role("button",name="Login",exact=True).click()
    expect(page.get_by_role("heading",name="Ciao, CI!")).to_be_visible()
    page.get_by_role("link",name="Account da confermare",exact=True).click()
    expect(page.get_by_role("heading",name="Richieste in attesa (2)")).to_be_visible()
    expect(page.get_by_text("ci-applicant",exact=True)).to_be_visible()
    page.once("dialog",lambda d:d.accept())
    page.get_by_role("button",name="Approva ci-applicant").click()
    expect(page.get_by_role("status")).to_contain_text("Account approvato")
    expect(page.get_by_role("heading",name="Richieste in attesa (1)")).to_be_visible()
    page.once("dialog",lambda d:d.accept())
    page.get_by_role("button",name="Rifiuta ci-reject").click()
    expect(page.get_by_role("status")).to_have_text("Richiesta rifiutata.")
    expect(page.get_by_text("Nessun account da confermare.")).to_be_visible()
    assert not pending_requests
    page.goto("http://127.0.0.1:4173/configuration/storage")
    expect(page.get_by_role("heading",name="Regole di stoccaggio")).to_be_visible()
    page.get_by_role("button",name="+ Nuova regola").click()
    page.get_by_label("Nome *").fill("Regola test")
    page.get_by_label("Seleziona origine").select_option("TEST-A")
    page.get_by_label("Seleziona destinazione").select_option("TEST-B")
    page.get_by_label("Tipo di regola").select_option("group")
    page.get_by_label("Regola attiva").check()
    if os.environ.get("UI_SCREENSHOTS"): page.screenshot(path="/tmp/ecotrack-rule-form.png",full_page=True)
    page.get_by_role("button",name="Salva regola").click()
    expect(page.get_by_text("Regola salvata.",exact=False)).to_be_visible()
    expect(page.get_by_text("Regola test",exact=True)).to_be_visible()
    page.get_by_role("button",name="Modifica",exact=True).click()
    page.get_by_label("Tipo di regola").select_option("same_cell")
    page.get_by_role("button",name="Salva regola").click()
    expect(page.get_by_text("Versione 2",exact=True)).to_be_visible()
    page.get_by_role("button",name="Storico",exact=True).click()
    expect(page.get_by_role("heading",name="Storico · Regola test")).to_be_visible()
    page.evaluate("window.history.pushState({}, '', '/maps/1'); window.dispatchEvent(new PopStateEvent('popstate'))")
    expect(page.get_by_role("heading",name="Area di prova")).to_be_visible()
    expect(page.get_by_role("button",name="A1, SAC-002, 2 sacchi")).to_be_visible()
    page.get_by_label("Strato",exact=True).select_option("1")
    expect(page.get_by_role("button",name="A1, SAC-001, 2 sacchi")).to_be_visible()
    page.get_by_role("button",name="A1, SAC-001, 2 sacchi").click()
    modal=page.get_by_role("dialog",name="Cella A1")
    expect(modal).to_be_visible()
    assert modal.evaluate("dialog => dialog.matches(':modal')")
    expect(modal.get_by_text("Strato 2 · SAC-002",exact=True)).to_be_visible()
    expect(modal.get_by_text("Strato 1 · SAC-001",exact=True)).to_be_visible()
    # The normal read-only view still requires explicit edit activation.
    expect(modal.get_by_role("button",name="+ Aggiungi al livello 3")).to_have_count(0)
    modal.get_by_role("button",name="Modifica cella",exact=True).click()
    modal.get_by_role("button",name="+ Aggiungi al livello 3").click()
    modal.get_by_label("Riferimento (codice sacco) *").fill("BLOCCATO")
    modal.get_by_label("Codice rifiuto *").select_option("TEST-A")
    modal.get_by_role("button",name="Salva posizione").click()
    expect(modal.get_by_role("alert")).to_contain_text("Posizionamento non consentito")
    expect(modal.get_by_role("alert")).to_contain_text("Condizione di prova")
    modal.get_by_label("Riferimento (codice sacco) *").fill("SAC-003")
    modal.get_by_role("button",name="Salva posizione").click()
    expect(modal.get_by_role("status")).to_have_text("Modifica salvata.")
    expect(modal.get_by_text("Strato 3 · SAC-003",exact=True)).to_be_visible()
    assert len(bags)==3
    # Update the newly inserted reference and metadata, using the same API.
    modal.locator(".storage-stack-item").filter(has_text="SAC-003").get_by_role("button",name="Modifica",exact=True).click()
    expect(modal.get_by_label("Riferimento (codice sacco) *")).to_have_value("SAC-003")
    modal.get_by_label("Riferimento (codice sacco) *").fill("SAC-003-REV")
    modal.get_by_label("Peso (kg)").fill("12.5")
    modal.get_by_label("Note").fill("Riferimento test aggiornato")
    modal.get_by_role("button",name="Salva posizione").click()
    expect(modal.get_by_text("Strato 3 · SAC-003-REV",exact=True)).to_be_visible()
    expect(modal.get_by_text("Riferimento test aggiornato",exact=False)).to_be_visible()
    page.set_viewport_size({"width":390,"height":844})
    assert modal.evaluate("dialog => dialog.getBoundingClientRect().width <= innerWidth && dialog.scrollWidth <= dialog.clientWidth + 1"),"Mobile dialog overflow"
    if os.environ.get("UI_SCREENSHOTS"): page.screenshot(path="/tmp/ecotrack-cell-modal-mobile.png")
    page.keyboard.press("Escape")
    expect(modal).to_have_count(0)
    page.set_viewport_size({"width":1440,"height":1000})
    expect(page.get_by_role("button",name="A1, SAC-003-REV, 3 sacchi")).to_be_visible()
    # Move mode must close the dialog and leave target selection working.
    page.get_by_role("button",name="A1, SAC-003-REV, 3 sacchi").click()
    modal.get_by_role("button",name="Sposta",exact=True).click()
    expect(modal).to_have_count(0)
    page.get_by_role("button",name="B1, libera nel livello, 0 sacchi").click()
    expect(page.get_by_role("button",name="B1, SAC-003-REV, 1 sacchi")).to_be_visible()
    page.get_by_role("button",name="B1, SAC-003-REV, 1 sacchi").click()
    other=page.get_by_role("dialog",name="Cella B1")
    expect(other.get_by_text("Strato 1 · SAC-003-REV",exact=True)).to_be_visible()
    page.once("dialog",lambda d:d.accept())
    other.get_by_role("button",name="Rimuovi",exact=True).click()
    expect(other.get_by_text("Cella libera.")).to_be_visible()
    other.get_by_role("button",name="Chiudi",exact=True).click()
    expect(other).to_have_count(0)
    # The empty cell also opens the modal and exposes the insertion form.
    page.get_by_role("button",name="B1, libera nel livello, 0 sacchi").click()
    expect(other.get_by_text("Cella libera.")).to_be_visible()
    other.get_by_role("button",name="+ Aggiungi al livello 1").click()
    other.get_by_label("Riferimento (codice sacco) *").fill("SAC-EMPTY")
    other.get_by_label("Codice rifiuto *").select_option("TEST-B")
    other.get_by_role("button",name="Salva posizione").click()
    expect(other.get_by_text("Strato 1 · SAC-EMPTY",exact=True)).to_be_visible()
    if os.environ.get("UI_SCREENSHOTS"): page.screenshot(path="/tmp/ecotrack-cell-modal.png")
    other.get_by_role("button",name="Chiudi",exact=True).click()
    page.get_by_role("button",name="Selezione multipla",exact=True).click()
    page.get_by_role("button",name="B2, libera nel livello, 0 sacchi").click()
    expect(page.get_by_role("dialog")).to_have_count(0)
    expect(page.get_by_text("1 celle selezionate",exact=True)).to_be_visible()
    page.get_by_role("button",name="Termina selezione",exact=True).click()
    page.get_by_role("button",name="Modifica dati",exact=True).click()
    page.get_by_label("Nome *",exact=True).fill("Area aggiornata")
    page.get_by_role("button",name="Salva dati",exact=True).click()
    expect(page.get_by_role("heading",name="Area aggiornata")).to_be_visible()
    if os.environ.get("UI_SCREENSHOTS"): page.screenshot(path="/tmp/ecotrack-map.png",full_page=True)
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),"Mobile page overflow"
    if os.environ.get("UI_SCREENSHOTS"): page.screenshot(path="/tmp/ecotrack-map-mobile.png",full_page=True)
    user.update(roleId=113,roleCode="OPERATOR",roleLabel="Operatore",permissions=dict(read=True,write=False,update=False,delete=False))
    page.goto("http://127.0.0.1:4173/configuration/storage")
    expect(page.get_by_role("heading",name="Accesso non autorizzato")).to_be_visible()
    page.goto("http://127.0.0.1:4173/configuration/registrations")
    expect(page.get_by_role("heading",name="Accesso non autorizzato")).to_be_visible()
    expect(page.get_by_role("link",name="Account da confermare")).to_have_count(0)
    page.goto("http://127.0.0.1:4173/maps/1")
    expect(page.get_by_role("heading",name="Area aggiornata")).to_be_visible()
    expect(page.get_by_role("button",name="Modifica",exact=True)).to_have_count(0)
    page.get_by_role("button",name="A1, SAC-002, 2 sacchi").click()
    readonly=page.get_by_role("dialog",name="Cella A1")
    expect(readonly.get_by_text("Strato 2 · SAC-002",exact=True)).to_be_visible()
    expect(readonly.get_by_role("button",name="Modifica cella")).to_have_count(0)
    expect(readonly.get_by_role("button",name="Modifica",exact=True)).to_have_count(0)
    expect(readonly.get_by_role("button",name="Rimuovi",exact=True)).to_have_count(0)
    expect(readonly.get_by_role("button",name="+ Aggiungi al livello 3")).to_have_count(0)
    readonly.get_by_role("button",name="Chiudi").click()
    assert not errors,errors
    print("UI smoke OK: administrator access, create/edit/history rules, layer navigation, stacking, blocked placement, successful placement, responsive render, cell modal (read-only, insert, edit, move, remove, empty cell, multipick, Escape).")
    browser.close()
