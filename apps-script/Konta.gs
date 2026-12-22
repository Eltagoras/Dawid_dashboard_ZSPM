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
      return wynik_({ok:true,id,nazwa:String(row[1]||login)});
    } finally {lock.releaseLock()}
  } catch (_) {return wynik_({ok:false,code:'service'})}
}
