<?php
require __DIR__.'/rubika_lib.php';
define('SETUP_CODE',env('SETUP_CODE','CHANGE_ME'));
$dir=dirname(__DIR__).'/rh_private'; if(!is_dir($dir)) mkdir($dir,0700,true);
if(!is_file("$dir/.htaccess")) file_put_contents("$dir/.htaccess","Require all denied\n"); // اگر پوشه داخل وب باشد
$https=!empty($_SERVER['HTTPS']);
ini_set('display_errors','0'); ini_set('session.use_strict_mode','1');
set_exception_handler(function($e){error_log($e);http_response_code(500);echo '{"error":"خطای سرور"}';});
if((int)($_SERVER['CONTENT_LENGTH']??0)>220*1048576) exit;
session_set_cookie_params(['httponly'=>true,'samesite'=>'Strict','secure'=>$https]); session_start();
header('Content-Type: application/json; charset=utf-8'); header('X-Content-Type-Options: nosniff');
function out($d,$c=200){http_response_code($c);echo json_encode($d,JSON_UNESCAPED_UNICODE);exit;}
function fail($m,$c=400){out(['error'=>$m],$c);}
$db=new PDO("sqlite:$dir/db.sqlite",null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$db->exec("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,phone TEXT UNIQUE,name TEXT,pass TEXT,role TEXT,note TEXT DEFAULT '',favs TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,uid INT,name TEXT,phone TEXT,items TEXT,total INT,status TEXT DEFAULT 'new',payref TEXT DEFAULT '',at TEXT);
CREATE TABLE IF NOT EXISTS msgs(id INTEGER PRIMARY KEY,body TEXT,at TEXT);
CREATE TABLE IF NOT EXISTS visits(day TEXT PRIMARY KEY,n INT);
CREATE TABLE IF NOT EXISTS hits(ip TEXT,at INT)");
function q($s,$p=[]){global $db;$x=$db->prepare($s);$x->execute($p);return $x;}
$db->exec("PRAGMA busy_timeout=4000;CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY,at TEXT,uid INT,ip TEXT,event TEXT,detail TEXT)");
function lg($event,$detail='',$uid=null){q('INSERT INTO log(at,uid,ip,event,detail) VALUES(?,?,?,?,?)',[date('c'),$uid??($_SESSION['uid']??null),$_SERVER['REMOTE_ADDR']??'',$event,mb_substr($detail,0,200)]);}
$bk="$dir/backup-".date('D').".sqlite"; // بکاپ روزانه، هفت نسخه
if(!is_file($bk)||date('Ymd',filemtime($bk))!=date('Ymd')){@unlink($bk);$db->exec("VACUUM INTO ".$db->quote($bk));}
require __DIR__.'/extra.php';
$db->exec("CREATE TABLE IF NOT EXISTS wallet(id INTEGER PRIMARY KEY,uid INT,amount INT,note TEXT,at TEXT);CREATE TABLE IF NOT EXISTS qa(id INTEGER PRIMARY KEY,uid INT,body TEXT,answer TEXT DEFAULT '',at TEXT);CREATE TABLE IF NOT EXISTS votes(uid INT,poll INT,choice INT,PRIMARY KEY(uid,poll));CREATE TABLE IF NOT EXISTS nazr(uid INT,n INT,at TEXT);CREATE TABLE IF NOT EXISTS downloads(uid INT,title TEXT,at TEXT)");
$a=$_GET['a']??'';
feed_table($db);
if($a=='hook'){$key=env('RUBIKA_WEBHOOK_KEY');if(strlen($key)<24||!hash_equals($key,(string)($_GET['key']??''))) fail('نامعتبر',403);
 $u=json_decode((string)file_get_contents('php://input',false,null,0,100000),true)?:[];save_update($db,$u['update']??$u);out(['ok'=>1]);}
if($a=='feed') out(['items'=>q('SELECT body text,at,image FROM feed ORDER BY at DESC,id DESC LIMIT 20')->fetchAll()]);
if($_SERVER['REQUEST_METHOD']=='POST' && ($_SERVER['HTTP_X_RH']??'')!='1') fail('درخواست نامعتبر',403);
$in=json_decode(file_get_contents('php://input'),true)?:[];
$s=fn($k,$n=200)=>mb_substr(trim((string)($in[$k]??'')),0,$n);
function limit($max){$ip=($_SERVER['REMOTE_ADDR']??'').($_GET['a']??'');q('DELETE FROM hits WHERE at<?',[time()-900]);
 if(q('SELECT COUNT(*) c FROM hits WHERE ip=?',[$ip])->fetch()['c']>=$max) fail('کمی بعد دوباره تلاش کنید',429);q('INSERT INTO hits VALUES(?,?)',[$ip,time()]);}
foreach(['raw TEXT','stocked INT DEFAULT 0','authority TEXT','sms INT DEFAULT 0'] as $col){try{$db->exec("ALTER TABLE ".($col[0]=='s'&&$col[1]=='m'?'users':'orders')." ADD COLUMN $col");}catch(PDOException $e){}}
$me=isset($_SESSION['uid'])?q('SELECT pass,id,phone,name,role,favs,sms FROM users WHERE id=?',[$_SESSION['uid']])->fetch():null;
if($me){if(($_SESSION['ph']??'')!==md5($me['pass'])){$me=null;$_SESSION=[];}else unset($me['pass']);}
if($me&&$me['role']=='admin'){if(time()-($_SESSION['seen']??time())>1800){$me=null;$_SESSION=[];}else $_SESSION['seen']=time();}
if($me&&$me['role']=='blocked'){$me=null;session_destroy();}
$post=$_SERVER['REQUEST_METHOD']=='POST';
if($a=='visit'&&$post){q('INSERT INTO visits VALUES(?,1) ON CONFLICT(day) DO UPDATE SET n=n+1',[date('Y-m-d')]);out(['ok'=>1]);}
if($a=='me') out(['user'=>$me?:null]);
if($a=='register'&&$post){limit(5);$p=$s('phone',15);$pw=(string)($in['pass']??'');
 if(!preg_match('/^09\d{9}$/',$p)||strlen($pw)<8) fail('موبایل ۰۹ با اعداد انگلیسی و رمز دست‌کم ۸ نویسه');
 $role=(SETUP_CODE!='CHANGE_ME'&&hash_equals(SETUP_CODE,$s('code'))&&!q("SELECT 1 FROM users WHERE role='admin'")->fetch())?'admin':'user';
 try{q('INSERT INTO users(phone,name,pass,role) VALUES(?,?,?,?)',[$p,$s('name'),password_hash($pw,PASSWORD_DEFAULT),$role]);}catch(PDOException $e){fail('این شماره ثبت شده است');}
 session_regenerate_id(true);$_SESSION['uid']=$db->lastInsertId();$_SESSION['ph']=md5(q('SELECT pass FROM users WHERE id=?',[$_SESSION['uid']])->fetchColumn());out(['ok'=>1]);}
if($a=='login'&&$post){limit(8);$fk='fail:'.$s('phone',15);if(q('SELECT COUNT(*) FROM hits WHERE ip=? AND at>?',[$fk,time()-900])->fetchColumn()>=10) fail('ورود این شماره موقتاً قفل شده؛ ۱۵ دقیقه دیگر',429);$u=q('SELECT * FROM users WHERE phone=?',[$s('phone',15)])->fetch();
 if(!$u||!password_verify((string)($in['pass']??''),$u['pass'])||$u['role']=='blocked'){q('INSERT INTO hits VALUES(?,?)',[$fk,time()]);lg('ورود ناموفق',$s('phone',15));fail('شماره یا رمز نادرست است',401);}
 if($u['role']=='admin') lg('ورود مدیر','',$u['id']);$_SESSION['seen']=time();
 session_regenerate_id(true);$_SESSION['uid']=$u['id'];$_SESSION['ph']=md5($u['pass']);out(['ok'=>1]);}
if($a=='logout'&&$post){session_destroy();out(['ok'=>1]);}
if($a=='order'&&$post){limit(10);[$list,$total]=price($in['items']??[],$s('coupon',30));$m=$s('method',10);$phone=$s('phone',15);
 if($m=='wallet'&&!$me) fail('برای کیف پول وارد شوید',401);
 $db->exec('BEGIN IMMEDIATE');
 if($m=='wallet'&&balance($me['id'])<$total){$db->exec('ROLLBACK');fail('موجودی کیف پول کافی نیست');}
 q('INSERT INTO orders(uid,name,phone,items,total,at,raw) VALUES(?,?,?,?,?,?,?)',[$me['id']??null,$s('name'),$phone,implode('، ',array_map(fn($i)=>$i['title'].' × '.$i['qty'],$list)),$total,date('c'),json_encode($list)]);$id=$db->lastInsertId();
 if($m=='wallet') q('INSERT INTO wallet(uid,amount,note,at) VALUES(?,?,?,?)',[$me['id'],-$total,"سفارش $id",date('c')]);
 $db->exec('COMMIT');
 if($m=='wallet'){paid($id,'wallet');out(['ok'=>1,'id'=>$id]);}
 sms($phone,"سفارش $id ثبت شد. ریحانة الحسین");
 if($m=='online'&&$cfg['zarinpal']){$r=http('https://payment.zarinpal.com/pg/v4/payment/request.json',['merchant_id'=>$cfg['zarinpal'],'amount'=>$total*10,'callback_url'=>$cfg['site']."/server.php?a=callback",'description'=>"سفارش $id"]);
  $au=$r['data']['authority']??null;if(!$au) fail("سفارش $id ثبت شد ولی اتصال به درگاه ناموفق بود");q('UPDATE orders SET authority=? WHERE id=?',[$au,$id]);out(['url'=>"https://www.zarinpal.com/pg/StartPay/$au"]);}
 out(['ok'=>1,'id'=>$id]);}
if($a=='callback'){$o=q('SELECT * FROM orders WHERE authority=?',[(string)($_GET['Authority']??'')])->fetch();$ok=false;
 if($o&&($_GET['Status']??'')=='OK'){$r=http('https://payment.zarinpal.com/pg/v4/payment/verify.json',['merchant_id'=>$cfg['zarinpal'],'amount'=>$o['total']*10,'authority'=>$o['authority']]);
  if(in_array($r['data']['code']??0,[100,101])){paid($o['id'],(string)$r['data']['ref_id']);$ok=true;}}
 header('Content-Type: text/html; charset=utf-8');echo '<meta name="viewport" content="width=device-width"><p dir="rtl">'.($ok?'پرداخت موفق بود.':'پرداخت تأیید نشد.').' <a href="./#account">بازگشت به سایت</a></p>';exit;}
if($a=='msg'&&$post){limit(5);q('INSERT INTO msgs(body,at) VALUES(?,?)',[$s('body',3000),date('c')]);out(['ok'=>1]);}
if($a=='qa') out(['items'=>q("SELECT body,answer FROM qa WHERE answer!='' OR uid=? ORDER BY id DESC LIMIT 100",[$me['id']??0])->fetchAll()]);
if($a=='polls') out(['counts'=>q('SELECT poll,choice,COUNT(*) n FROM votes GROUP BY poll,choice')->fetchAll()]);
if($a=='nazr') out(['total'=>(int)q('SELECT COALESCE(SUM(n),0) s FROM nazr')->fetch()['s']]);
$db->exec("CREATE TABLE IF NOT EXISTS ideas(id INTEGER PRIMARY KEY,uid INT,cat TEXT,title TEXT,body TEXT,ok INT DEFAULT 0);CREATE TABLE IF NOT EXISTS likes(uid INT,idea INT,PRIMARY KEY(uid,idea));CREATE TABLE IF NOT EXISTS salawat(uid INTEGER PRIMARY KEY,data TEXT)");
$adm=$me&&$me['role']=='admin';
$db->exec("CREATE TABLE IF NOT EXISTS cliplikes(uid INT,clip TEXT,PRIMARY KEY(uid,clip));CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY,uid INT,clip TEXT,body TEXT,ok INT DEFAULT 0)");
if($a=='clip'&&!$post){$c=(string)($_GET['c']??'');$id=$me['id']??0;out(['admin'=>$adm,'likes'=>(int)q('SELECT COUNT(*) FROM cliplikes WHERE clip=?',[$c])->fetchColumn(),'mine'=>(bool)q('SELECT 1 FROM cliplikes WHERE clip=? AND uid=?',[$c,$id])->fetch(),
 'comments'=>q('SELECT c.id,c.body,c.ok,u.name FROM comments c LEFT JOIN users u ON u.id=c.uid WHERE clip=? AND (ok=1 OR uid=? OR ?=1) ORDER BY c.id DESC LIMIT 50',[$c,$id,(int)$adm])->fetchAll()]);}
if($a=='ideas') out(['admin'=>$adm,'items'=>q('SELECT id,cat,title,body,ok,(SELECT COUNT(*) FROM likes WHERE idea=ideas.id) likes FROM ideas WHERE ok=1 OR uid=? OR ?=1 ORDER BY ok,likes DESC,id DESC LIMIT 100',[$me['id']??0,(int)$adm])->fetchAll()]);
if(!$me) fail('وارد شوید',401);
if($a=='cliplike'&&$post){$k=[$me['id'],$s('clip',300)];if(q('SELECT 1 FROM cliplikes WHERE uid=? AND clip=?',$k)->fetch()) q('DELETE FROM cliplikes WHERE uid=? AND clip=?',$k);else q('INSERT INTO cliplikes VALUES(?,?)',$k);out(['ok'=>1]);}
if($a=='comment'&&$post){limit(8);if($s('body',300)==='') fail('نظر خالی است');q('INSERT INTO comments(uid,clip,body) VALUES(?,?,?)',[$me['id'],$s('clip',300),$s('body',300)]);out(['ok'=>1]);}
if(($a=='okcomment'||$a=='delcomment')&&$post){if(!$adm) fail('فقط مدیر',403);q($a=='okcomment'?'UPDATE comments SET ok=1 WHERE id=?':'DELETE FROM comments WHERE id=?',[(int)($in['id']??0)]);out(['ok'=>1]);}
if($a=='addidea'&&$post){limit(5);if($s('title',80)===''||$s('body',1000)==='') fail('عنوان و توضیح را بنویسید');q('INSERT INTO ideas(uid,cat,title,body) VALUES(?,?,?,?)',[$me['id'],$s('cat',20),$s('title',80),$s('body',1000)]);out(['ok'=>1]);}
if($a=='like'&&$post){q('INSERT OR IGNORE INTO likes SELECT ?,id FROM ideas WHERE id=? AND ok=1',[$me['id'],(int)($in['id']??0)]);out(['ok'=>1]);}
if($a=='okidea'&&$post){if(!$adm) fail('فقط مدیر',403);q('UPDATE ideas SET ok=1 WHERE id=?',[(int)($in['id']??0)]);out(['ok'=>1]);}
if($a=='sal'&&$post){$old=json_decode((string)q('SELECT data FROM salawat WHERE uid=?',[$me['id']])->fetchColumn(),true)?:[];$new=(array)($in['data']??[]);
 $r=(string)($in['reset']??'');if($r!==''){$days=$old['days']??[];$old['total']=max(0,(int)($old['total']??0)-(int)($days[$r]??0));if(isset($days[$r]))$days[$r]=0;$old['days']=$days;q('INSERT OR REPLACE INTO salawat VALUES(?,?)',[$me['id'],json_encode($old)]);out(['ok'=>1]);}
 $days=$old['days']??[];foreach(array_slice((array)($new['days']??[]),-400,null,true) as $k=>$n) if(preg_match('/^\d{4}-\d\d-\d\d$/',$k)) $days[$k]=max($days[$k]??0,min(100000,(int)$n));
 ksort($days);$d=['days'=>(object)$days,'total'=>max((int)($old['total']??0),(int)($new['total']??0)),'bestRun'=>max((int)($old['bestRun']??0),(int)($new['bestRun']??0)),'goal'=>(int)($new['goal']??$old['goal']??315)];
 q('INSERT OR REPLACE INTO salawat VALUES(?,?)',[$me['id'],json_encode($d)]);out(['data'=>$d]);}
if($a=='vote'&&$post){$p=(int)($in['poll']??0);$c=(int)($in['choice']??-1);$ok=false;foreach(site_data()['polls']??[] as $x) if($x['id']==$p&&$c>=0&&$c<count(explode('|',$x['options']))) $ok=true;if(!$ok) fail('گزینه نامعتبر');
 q('INSERT OR REPLACE INTO votes VALUES(?,?,?)',[$me['id'],$p,$c]);out(['ok'=>1]);}
if($a=='addnazr'&&$post){limit(20);$n=(int)($in['n']??0);if($n<1||$n>100000) fail('تعداد باید بین ۱ تا ۱۰۰٬۰۰۰ باشد');q('INSERT INTO nazr VALUES(?,?,?)',[$me['id'],$n,date('c')]);out(['ok'=>1]);}
if($a=='ask'&&$post){limit(5);if($s('body',1000)==='') fail('پرسش خالی است');q('INSERT INTO qa(uid,body,at) VALUES(?,?,?)',[$me['id'],$s('body',1000),date('c')]);out(['ok'=>1]);}
if($a=='dl'&&$post){q('INSERT INTO downloads VALUES(?,?,?)',[$me['id'],$s('title'),date('c')]);out(['ok'=>1]);}
if($a=='mine') out(['balance'=>balance($me['id']),'downloads'=>q('SELECT title,at FROM downloads WHERE uid=? ORDER BY at DESC LIMIT 50',[$me['id']])->fetchAll(),'orders'=>q('SELECT id,items,total,status,at FROM orders WHERE uid=? ORDER BY id DESC',[$me['id']])->fetchAll()]);
if($a=='favs'&&$post){q('UPDATE users SET favs=? WHERE id=?',[json_encode(array_slice((array)($in['favs']??[]),0,100)),$me['id']]);out(['ok'=>1]);}
if($a=='profile'&&$post){limit(8);q('UPDATE users SET name=?,sms=? WHERE id=?',[$s('name'),empty($in['sms'])?0:1,$me['id']]);
 $new=(string)($in['pass']??'');if($new!==''){$h=q('SELECT pass FROM users WHERE id=?',[$me['id']])->fetch()['pass'];if(strlen($new)<8||!password_verify((string)($in['old']??''),$h)) fail('رمز فعلی نادرست یا رمز تازه کوتاه است');$nh=password_hash($new,PASSWORD_DEFAULT);q('UPDATE users SET pass=? WHERE id=?',[$nh,$me['id']]);session_regenerate_id(true);$_SESSION['ph']=md5($nh);}out(['ok'=>1]);}
if($me['role']!='admin') fail('دسترسی ندارید',403);
if($post&&in_array($a,['setorder','setuser','credit','broadcast','restore','publish','upload','clip','answer','backupnow'])) lg($a,json_encode(array_intersect_key($in,array_flip(['id','amount','role','status'])),JSON_UNESCAPED_UNICODE));
if($a=='credit'&&$post){$id=(int)($in['id']??0);$m=(int)($in['amount']??0);if(!$m||abs($m)>100000000) fail('مبلغ نامعتبر');if(!q('SELECT 1 FROM users WHERE id=?',[$id])->fetch()) fail('کاربر پیدا نشد');
 $db->exec('BEGIN IMMEDIATE');if(balance($id)+$m<0){$db->exec('ROLLBACK');fail('موجودی کافی نیست');}q('INSERT INTO wallet(uid,amount,note,at) VALUES(?,?,?,?)',[$id,$m,$s('note',100)?:'شارژ مدیر',date('c')]);$db->exec('COMMIT');out(['ok'=>1]);}
$all=fn($sql,$p=[])=>q($sql,$p)->fetchAll();
if($a=='overview') out(['کاربران'=>q('SELECT COUNT(*) FROM users')->fetchColumn(),'سفارش‌ها'=>q('SELECT COUNT(*) FROM orders')->fetchColumn(),'منتظر بررسی'=>q("SELECT COUNT(*) FROM orders WHERE status='new'")->fetchColumn(),'درآمد (تومان)'=>(int)q("SELECT SUM(total) FROM orders WHERE status IN('paid','sent')")->fetchColumn(),'موجودی کیف پول‌ها'=>(int)q('SELECT SUM(amount) FROM wallet')->fetchColumn(),'بازدید امروز'=>(int)q('SELECT n FROM visits WHERE day=?',[date('Y-m-d')])->fetchColumn()]);
if($a=='users') out(['items'=>$all("SELECT id,name,phone,role,note,(SELECT COALESCE(SUM(amount),0) FROM wallet WHERE uid=users.id) balance,(SELECT COUNT(*) FROM orders WHERE uid=users.id) orders FROM users ORDER BY id DESC LIMIT 1000")]);
if($a=='txs') out(['items'=>$all('SELECT w.at,u.name,u.phone,w.amount,w.note FROM wallet w LEFT JOIN users u ON u.id=w.uid ORDER BY w.id DESC LIMIT 200')]);
if($a=='orders') out(['items'=>$all('SELECT id,name,phone,items,total,status,payref,at FROM orders ORDER BY id DESC LIMIT 200')]);
if($a=='sales'){$r=[(string)($_GET['from']??'0000'),(string)($_GET['to']??'9999')];$rows=$all("SELECT substr(at,1,10) day,total,raw FROM orders WHERE status IN('paid','sent') AND substr(at,1,10) BETWEEN ? AND ?",$r);$days=[];$items=[];$sum=0;
 foreach($rows as $o){$days[$o['day']]=($days[$o['day']]??0)+$o['total'];$sum+=$o['total'];foreach(json_decode($o['raw']??'',true)?:[] as $i) $items[$i['title']]=($items[$i['title']]??0)+$i['qty'];}
 ksort($days);arsort($items);out(['count'=>count($rows),'sum'=>$sum,'days'=>(object)$days,'items'=>(object)$items]);}
if($a=='seclog') out(['items'=>$all('SELECT at,event,ip,detail FROM log ORDER BY id DESC LIMIT 200')]);
if($a=='backups') out(['items'=>array_map(fn($f)=>['name'=>basename($f),'at'=>date('c',filemtime($f)),'size'=>filesize($f)],glob("$dir/*.sqlite")?:[])]);
if($a=='backupnow'&&$post){$n="$dir/manual-".date('Ymd-His').'.sqlite';$db->exec('VACUUM INTO '.$db->quote($n));$old=glob("$dir/manual-*.sqlite");foreach(array_slice($old,0,-10) as $f) unlink($f);out(['ok'=>1]);}
if($a=='dash') out([
 'orders'=>q('SELECT * FROM orders ORDER BY id DESC LIMIT 200')->fetchAll(),
 'msgs'=>q('SELECT * FROM msgs ORDER BY id DESC LIMIT 100')->fetchAll(),
 'users'=>q("SELECT u.id,u.name,u.phone,u.role,u.note,COUNT(o.id) orders,COALESCE(SUM(o.total),0) total FROM users u LEFT JOIN orders o ON o.uid=u.id AND o.status!='canceled' GROUP BY u.id")->fetchAll(),
 'visits'=>q('SELECT * FROM visits ORDER BY day DESC LIMIT 30')->fetchAll(),
 'income'=>q("SELECT substr(at,1,7) month,SUM(total) sum FROM orders WHERE status IN('paid','sent') GROUP BY 1 ORDER BY 1 DESC")->fetchAll()]);
if($a=='setorder'&&$post){$id=(int)$in['id'];$st=$s('status',10);if(!in_array($st,['new','paid','sent','canceled'])) fail('وضعیت نامعتبر');
 $o=q('SELECT * FROM orders WHERE id=?',[$id])->fetch();if(!$o||$o['status']=='canceled') fail('سفارش لغوشده قابل تغییر نیست');
 if($st=='canceled'&&$o['stocked']) restock($o);if($st=='paid') paid($id,$s('payref',60));else q('UPDATE orders SET status=?,payref=? WHERE id=?',[$st,$s('payref',60),$id]);
 $o=q('SELECT * FROM orders WHERE id=?',[$id])->fetch();if($st=='canceled'&&$o['payref']=='wallet'){q("UPDATE orders SET payref='refunded' WHERE id=?",[$id]);q('INSERT INTO wallet(uid,amount,note,at) VALUES(?,?,?,?)',[$o['uid'],$o['total'],"بازگشت سفارش $id",date('c')]);}out(['ok'=>1]);}
if($a=='setuser'&&$post){if((int)$in['id']==$me['id']) fail('نقش خودتان را تغییر ندهید');q('UPDATE users SET role=?,note=? WHERE id=?',[in_array($s('role',7),['admin','blocked'])?$s('role',7):'user',$s('note',500),(int)$in['id']]);out(['ok'=>1]);}
if($a=='credit'&&$post){q('INSERT INTO wallet(uid,amount,note,at) VALUES(?,?,?,?)',[(int)$in['id'],(int)$in['amount'],'شارژ مدیر',date('c')]);out(['ok'=>1]);}
if($a=='broadcast'&&$post){$t=$s('text',300);if($t==='') fail('متن خالی است');$D=site_data();$D['site']['notice']=$t;file_put_contents(__DIR__.'/data.js','window.SITE_DATA = '.json_encode(['rev'=>uniqid()]+array_diff_key($D,['rev'=>1])+[],JSON_UNESCAPED_UNICODE).";\n",LOCK_EX);
 $to=array_column(q('SELECT phone FROM users WHERE sms=1')->fetchAll(),'phone');foreach(array_chunk($to,200) as $c) if($cfg['kavenegar']) http("https://api.kavenegar.com/v1/{$cfg['kavenegar']}/sms/send.json",['receptor'=>implode(',',$c),'message'=>$t."\nلغو۱۱",'sender'=>$cfg['sender']],false);out(['count'=>count($to)]);}
if($a=='report'){$r=[];foreach(q("SELECT raw FROM orders WHERE status IN('paid','sent') AND stocked=1")->fetchAll() as $o) foreach(json_decode($o['raw'],true)?:[] as $i) $r[$i['title']]=($r[$i['title']]??0)+$i['qty'];arsort($r);
 out(['sales'=>(object)$r,'stock'=>array_map(fn($p)=>[$p['title'],$p['stock']],site_data()['products'])]);}
if($a=='restore'&&$post){if(!password_verify((string)($in['pass']??''),q('SELECT pass FROM users WHERE id=?',[$me['id']])->fetchColumn())) fail('رمز مدیر نادرست است',401);$raw=base64_decode((string)($in['file']??''),true);if(!$raw||substr($raw,0,15)!=='SQLite format 3') fail('فایل پشتیبان نیست');
 $tmp="$dir/restore.tmp";file_put_contents($tmp,$raw);$t=new PDO("sqlite:$tmp");if($t->query('PRAGMA integrity_check')->fetchColumn()!=='ok'||!$t->query("SELECT 1 FROM sqlite_master WHERE name='users'")->fetchColumn()) fail('فایل خراب است');
 $t=null;$db=null;copy("$dir/db.sqlite","$dir/before-restore.sqlite");rename($tmp,"$dir/db.sqlite");out(['ok'=>1]);}
if($a=='clip'&&$post){$f=$_FILES['video']??null;if(!$f||$f['error']!==UPLOAD_ERR_OK) fail('فایل دریافت نشد؛ شاید از حجم مجاز هاست بزرگ‌تر است');
 $ext=['video/mp4'=>'mp4','video/webm'=>'webm'][(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name'])]??null;if(!$ext) fail('فقط mp4 یا webm');
 if(!is_dir(__DIR__.'/uploads')) mkdir(__DIR__.'/uploads',0755);$n='uploads/'.bin2hex(random_bytes(8)).".$ext";if(!move_uploaded_file($f['tmp_name'],__DIR__."/$n")) fail('ذخیره نشد',500);
 $clip=['id'=>time(),'title'=>mb_substr(trim((string)($_POST['title']??'')),0,150),'file'=>$n];$D=site_data();$old=$D['rev']??'';$k=($_POST['kind']??'')==='shorts'?'shorts':'clips';$clip['at']=time()*1000;$D[$k]=array_merge([$clip],$D[$k]??[]);
 file_put_contents(__DIR__.'/data.js','window.SITE_DATA = '.json_encode(['rev'=>uniqid()]+array_diff_key($D,['rev'=>1])+[],JSON_UNESCAPED_UNICODE).";\n",LOCK_EX);out(['clip'=>$clip,'old'=>$old,'rev'=>site_data()['rev']]);}
if($a=='questions') out(['items'=>q('SELECT id,body,answer FROM qa ORDER BY id DESC LIMIT 100')->fetchAll()]);
if($a=='answer'&&$post){q('UPDATE qa SET answer=? WHERE id=?',[$s('answer',3000),(int)$in['id']]);out(['ok'=>1]);}
if($a=='publish'&&$post){if(!is_array($in['data']??null)) fail('داده نامعتبر');if(($in['data']['rev']??'')!==(site_data()['rev']??'')) fail('اطلاعات سایت تغییر کرده است؛ صفحه را تازه کنید',409);$rev=uniqid();$in['data']['rev']=$rev;copy(__DIR__.'/data.js',"$dir/data-".date('Ymd-His').".js");
 file_put_contents(__DIR__.'/data.js','window.SITE_DATA = '.json_encode($in['data'],JSON_UNESCAPED_UNICODE).";\n",LOCK_EX);out(['ok'=>1,'rev'=>$rev]);}
if($a=='upload'&&$post){$raw=base64_decode($s('file',11000000),true);if(!$raw) fail('فایل نامعتبر');
 $ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','audio/mpeg'=>'mp3','application/pdf'=>'pdf'][(new finfo(FILEINFO_MIME_TYPE))->buffer($raw)]??null;if(!$ext) fail('فقط عکس، mp3 یا PDF');
 if(!is_dir(__DIR__.'/uploads')) mkdir(__DIR__.'/uploads',0755);if($ext!='mp3'&&$ext!='pdf'&&function_exists('imagewebp')){$im=imagecreatefromstring($raw);if($im){if(imagesx($im)>1200) $im=imagescale($im,1200);imagepalettetotruecolor($im);ob_start();imagewebp($im,null,80);$raw=ob_get_clean();$ext='webp';}}
 $n='uploads/'.bin2hex(random_bytes(8)).".$ext";if($s('kind',10)=='book'){if($ext!='pdf') fail('فقط فایل PDF');if(!is_dir(__DIR__.'/uploads/books')) mkdir(__DIR__.'/uploads/books',0755);$t=trim(preg_replace('/[^\p{L}\p{N} _-]+/u','',$s('name',60)));$n='uploads/books/'.($t!==''?$t:'book-'.time()).'.pdf';}if($s('kind',10)=='intro'){if($ext!='pdf') fail('فقط فایل PDF');if(!is_dir(__DIR__.'/uploads/pdf')) mkdir(__DIR__.'/uploads/pdf',0755);$n='uploads/pdf/intro.pdf';}file_put_contents(__DIR__."/$n",$raw);out(['path'=>$n]);}
if($a=='media'&&$post){
 $dirs=['gallery'=>'img','audio'=>'aud','clips'=>'vid','books'=>'pdf','pdf'=>'pdf','home'=>'img','logo'=>'img','qr'=>'img'];
 $types=['img'=>['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'],'aud'=>['audio/mpeg'=>'mp3','audio/mp4'=>'m4a','audio/x-m4a'=>'m4a','video/mp4'=>'m4a'],'vid'=>['video/mp4'=>'mp4','video/webm'=>'webm'],'pdf'=>['application/pdf'=>'pdf']];
 $dir2=(string)($_POST['dir']??'');if(!isset($dirs[$dir2])) fail('بخش نامعتبر');$path=__DIR__."/uploads/$dir2";
 $del=(string)($_POST['delete']??'');if($del!==''){$found=false;foreach(glob("$path/*")?:[] as $p){$x=explode('/',$p);if(end($x)===$del&&!preg_match('/\.txt$/',$del)){unlink($p);$found=true;}}if(!$found) fail('فایل پیدا نشد');lg('حذف فایل',"$dir2/$del");out(['ok'=>1]);}
 $f=$_FILES['file']??null;if(!$f||$f['error']!==UPLOAD_ERR_OK) fail('فایل دریافت نشد؛ شاید از حجم مجاز هاست بزرگ‌تر است');
 if($f['size']>200*1048576) fail('فایل بزرگ است');
 $ext=$types[$dirs[$dir2]][(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name'])]??null;if(!$ext) fail('نوع فایل برای این بخش مجاز نیست');
 $name=trim(preg_replace('/[^\p{L}\p{M}\p{N} _-]+/u','',mb_substr((string)($_POST['name']??''),0,60)));
 if($dir2=='home'){if(!in_array($name,['shop','prayers','maddahi','clips','gallery','salawat','martyrs','books'])) fail('بخش کاشی را انتخاب کنید');foreach(glob("$path/$name.*")?:[] as $p) unlink($p);}
 if($dir2=='pdf') $name='intro';
 if($dir2=='qr'){$name='qr';foreach(glob("$path/qr.*")?:[] as $p) unlink($p);}
 if($name==='') $name='file-'.date('Ymd-His');
 if(!is_dir($path)) mkdir($path,0755,true);
 if(!in_array($dir2,['home','pdf','qr'])&&is_file("$path/$name.$ext")) $name.='-'.bin2hex(random_bytes(3));
 if(!move_uploaded_file($f['tmp_name'],"$path/$name.$ext")) fail('ذخیره نشد',500);
 lg('بارگذاری',"$dir2/$name.$ext");out(['ok'=>1]);}
if($a=='backup'){$bk="$dir/download.tmp";@unlink($bk);$db->exec('VACUUM INTO '.$db->quote($bk));lg('دانلود پشتیبان');header('Content-Disposition: attachment; filename="backup.sqlite"');header('Content-Type: application/octet-stream');readfile($bk);exit;}
fail('یافت نشد',404);
