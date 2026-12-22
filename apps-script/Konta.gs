// Skrypt powiązany z prywatnym arkuszem „Konta”. Uruchom startDashboard jeden raz.
function startDashboard() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName('Konta');
  if (!sheet || sheet.getRange('A1').getValue() !== 'Login') throw Error('Wybierz arkusz kont ZSPM.');
  const props = PropertiesService.getScriptProperties();
  props.setProperty('book', book.getId());
  if (!props.getProperty('key')) props.setProperty('key', Utilities.getUuid() + Utilities.getUuid());
  onOpen();
  book.setActiveSheet(sheet);
  sheet.setActiveRange(sheet.getRange('A2'));
  if (!props.getProperty('user:' + sheet.getRange('D2').getValue())) noweHaslo();
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Dashboard')
    .addItem('Nadaj lub zmień hasło zaznaczonego konta', 'noweHaslo')
    .addToUi();
}

function podpis_(value) {
  const key = PropertiesService.getScriptProperties().getProperty('key');
  if (!key) throw Error('Uruchom startDashboard.');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(value,key));
}

// Hasła są losowe. Administrator nie wpisuje ani nie przechowuje ich w komórkach.
function noweHaslo() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getActiveSheet(), row = sheet.getActiveCell().getRow();
  if (sheet.getName() !== 'Konta' || row < 2) throw Error('Zaznacz login w zakładce Konta.');
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('book') !== book.getId()) throw Error('Uruchom startDashboard.');
  const login = String(sheet.getRange(row,1).getValue()).trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_.@-]{2,99}$/.test(login)) throw Error('Login musi mieć 3–100 znaków bez spacji i polskich liter.');
  const rows = sheet.getRange(2,1,sheet.getLastRow()-1,4).getValues();
  const id = String(sheet.getRange(row,4).getValue() || Utilities.getUuid());
  if (!/^[a-f0-9-]{36}$/i.test(id) || rows.some((r,i)=>i+2!==row && (String(r[0]).trim().toLowerCase()===login || r[3]===id))) throw Error('Sprawdź identyfikator lub powtórzony login.');
  const ui = SpreadsheetApp.getUi();
  if (props.getProperty('user:'+id) && ui.alert('Zmienić hasło dla '+login+'?', 'Stare hasło przestanie działać. Fraza danych klasy zostanie bez zmian.',ui.ButtonSet.YES_NO)!==ui.Button.YES) return;
  if (String(sheet.getRange(row,1).getValue()).trim().toLowerCase()!==login) throw Error('Zmieniono wiersz. Spróbuj ponownie.');
  const secret = podpis_('new:'+Utilities.getUuid()+Utilities.getUuid()).slice(0,24);
  props.setProperty('user:'+id,podpis_(JSON.stringify([id,login,secret])));
  sheet.getRange(row,3,1,2).setValues([[true,id]]);
  SpreadsheetApp.flush();
  ui.showModalDialog(HtmlService.createHtmlOutput('<div style="font:16px Arial">Login <b>'+login+'</b><p>Skopiuj i zapisz hasło teraz. Nie będzie ponownie wyświetlane.</p><input readonly style="width:100%;font:18px monospace" onclick="this.select()" value="'+secret+'"><p>To hasło do logowania. Zachowaj osobną frazę do danych klasy.</p></div>').setWidth(410).setHeight(206),'Dostęp do dashboardu');
}

function wynik_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() { return wynik_({ok:false,code:'post_only'}); }

function doPost(e) {
  const denied = {ok:false,code:'denied'};
  try {
    if (!e || e.queryString || !e.postData || e.postData.contents.length>1500) return wynik_(denied);
    const req = JSON.parse(e.postData.contents);
    if (['tablica','dodajWpis','usunWpis','zmienKod','mojeWpisy'].includes(req.akcja)) return wynik_(tablica_(req));
    if (req.akcja!=='logowanie' || typeof req.login!=='string' || typeof req.haslo!=='string') return wynik_(denied);
    const login = req.login.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_.@-]{2,99}$/.test(login)) return wynik_(denied);
    const lock=LockService.getScriptLock();
    if (!lock.tryLock(2000)) return wynik_({ok:false,code:'busy'});
    try {
      const cache=CacheService.getScriptCache(), bucket=Math.floor(Date.now()/60000);
      const name='login:'+bucket+':'+podpis_(login), globalKey='all:'+bucket;
      const n=Number(cache.get(name)||0), total=Number(cache.get(globalKey)||0);
      if (n>=5 || total>=60) return wynik_({ok:false,code:'limit'});
      cache.put(name,String(n+1),65);
      cache.put(globalKey,String(total+1),65);
      const props=PropertiesService.getScriptProperties();
      const sheet=SpreadsheetApp.openById(props.getProperty('book')).getSheetByName('Konta');
      const rows=sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),4).getValues();
      const i=rows.findIndex(r=>String(r[0]).trim().toLowerCase()===login);
      const row=rows[i]||[], id=String(row[3]||'');
      const actual=podpis_(JSON.stringify([id,login,req.haslo]));
      const expected=props.getProperty('user:'+id)||podpis_('unused');
      let diff=actual.length^expected.length;
      for(let j=0;j<actual.length;j++) diff|=actual.charCodeAt(j)^expected.charCodeAt(j);
      if (diff!==0 || !id || row[2]!==true) return wynik_(denied);
      cache.remove(name);
      sheet.getRange(i+2,5).setValue(new Date()).setNumberFormat('yyyy-MM-dd HH:mm:ss');
      const board=Utilities.getUuid()+Utilities.getUuid();
      cache.put('board:'+podpis_(board),JSON.stringify({id,login,stamp:expected,until:Date.now()+3600000}),3600);
      return wynik_({ok:true,id,board,nazwa:String(row[1]||login)});
    } finally {lock.releaseLock()}
  } catch (_) {return wynik_({ok:false,code:'service'})}
}

// Tablica. Tylko opublikowane wpisy, bez zestawień uczniów i prywatnych notatek.
function tablica_(req) {
  const props=PropertiesService.getScriptProperties(), cache=CacheService.getScriptCache();
  const fail={ok:false,code:'denied'};
  const read=req.akcja==='tablica';
  const code=String(req.kod||'').trim();
  if (read && code && !/^[a-zA-Z0-9_-]{20}$/.test(code)) return fail;
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(2500)) return {ok:false,code:'busy'};
  try {
    let owner='';
    if(!read) {
      if(!/^[a-f0-9-]{72}$/i.test(req.token||''))return fail;
      const auth=JSON.parse(cache.get('board:'+podpis_(req.token))||'null');
      if(!auth||auth.until<Date.now()||props.getProperty('user:'+auth.id)!==auth.stamp)return fail;
      const sheet=SpreadsheetApp.openById(props.getProperty('book')).getSheetByName('Konta');
      const active=sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),4).getValues()
        .some(r=>r[2]===true&&String(r[3])===auth.id&&String(r[0]).trim().toLowerCase()===auth.login);
      if(!active)return fail;
      owner=auth.id;
    }
    const data=props.getProperties();
    const entries=Object.keys(data).filter(k=>k.startsWith('post:')).map(k=>JSON.parse(data[k]));
    const room=(id,a,g)=>'room:'+podpis_(JSON.stringify([id,a,g]));
    const access=x=>podpis_(room(x.owner,x.audience,x.group)+'|'+(data[room(x.owner,x.audience,x.group)]||'0')).slice(0,20);
    const item=x=>({id:x.id,tytul:x.tytul,tekst:x.tekst,data:x.data,audience:x.audience,group:x.group,rodzaj:'info'});
    if(read){
      return {ok:true,posts:entries.filter(x=>code?x.audience!=='all'&&access(x)===code:x.audience==='all').map(item)};
    }
    if(req.akcja==='dodajWpis'){
      const {audience,tytul,tekst,data}=req, group=audience==='all'?'':String(req.group||'').trim().toLowerCase();
      if(!['all','students','parents'].includes(audience)||typeof tytul!=='string'||!tytul.trim()||tytul.length>100||
        typeof tekst!=='string'||tekst.length>900||!/^\d{4}-\d\d-\d\d$/.test(data)||
        (audience!=='all'&&!/^[\p{L}0-9 ._-]{1,32}$/u.test(group)))return fail;
      if(entries.length>=120||entries.filter(x=>x.owner===owner).length>=40)return {ok:false,code:'full'};
      const x={owner,id:Utilities.getUuid(),audience,group,tytul,tekst,data};
      props.setProperty('post:'+x.id,JSON.stringify(x));entries.push(x);
    }else if(req.akcja==='usunWpis'||req.akcja==='zmienKod'){
      const x=entries.find(x=>x.owner===owner&&x.id===req.id);
      if(!x)return fail;
      if(req.akcja==='usunWpis'){props.deleteProperty('post:'+x.id);entries.splice(entries.indexOf(x),1)}
      else if(x.audience!=='all'){
        const k=room(owner,x.audience,x.group);
        data[k]=Utilities.getUuid();props.setProperty(k,data[k]);
      }
    }else if(req.akcja!=='mojeWpisy')return fail;
    return {ok:true,posts:entries.filter(x=>x.owner===owner).map(x=>({...item(x),kod:x.audience==='all'?'':access(x)}))};
  }finally{lock.releaseLock()}
}
