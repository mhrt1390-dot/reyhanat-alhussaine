<?php // تنظیمات محرمانه و ذخیرهٔ پیام‌های کانال
function env($k,$d=''){static $e=null;if($e===null){$f=dirname(__DIR__).'/rh_private/.env';
  $e=is_file($f)?(parse_ini_file($f,false,INI_SCANNER_RAW)?:[]):[];}
  return trim((string)($e[$k]??$d));}
function feed_table($db){$db->exec("CREATE TABLE IF NOT EXISTS feed(id TEXT PRIMARY KEY,body TEXT,at INT)");
  try{$db->exec("ALTER TABLE feed ADD COLUMN image TEXT DEFAULT ''");}catch(PDOException $x){}}
function rubika($method,$data){$c=curl_init('https://botapi.rubika.ir/v3/'.env('RUBIKA_TOKEN')."/$method");
  curl_setopt_array($c,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>json_encode((object)$data),CURLOPT_HTTPHEADER=>['Content-Type: application/json'],CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>20]);
  $r=json_decode((string)curl_exec($c),true);curl_close($c);return $r['data']??null;}
function fetch_image($fileId){$url=rubika('getFile',['file_id'=>$fileId])['download_url']??'';
  if(strpos($url,'https://')!==0) return '';
  $raw='';$c=curl_init($url);curl_setopt_array($c,[CURLOPT_TIMEOUT=>30,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,
    CURLOPT_WRITEFUNCTION=>function($c,$part) use(&$raw){$raw.=$part;return strlen($raw)>5*1048576?0:strlen($part);}]);
  $ok=curl_exec($c);curl_close($c);if(!$ok) return '';
  $ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][(new finfo(FILEINFO_MIME_TYPE))->buffer($raw)]??'';
  if(!$ext) return '';
  if(!is_dir(__DIR__.'/uploads/feed')) mkdir(__DIR__.'/uploads/feed',0755,true);
  $n='uploads/feed/'.bin2hex(random_bytes(8)).".$ext";return file_put_contents(__DIR__."/$n",$raw)?$n:'';}
function save_update($db,$u){$m=$u['new_message']??null;if(!$m) return false;
  $chat=(string)($u['chat_id']??'');
  if($chat===''||$chat!==env('RUBIKA_CHAT_ID')){error_log('rubika chat_id: '.$chat);return false;}
  $id=(string)($m['message_id']??'');if($id==='') return false;
  $x=$db->prepare('SELECT 1 FROM feed WHERE id=?');$x->execute([$id]);if($x->fetch()) return false;
  $text=mb_substr((string)($m['text']??''),0,4000);
  $img=!empty($m['file']['file_id'])?fetch_image($m['file']['file_id']):'';
  if($text===''&&$img==='') return false;
  $db->prepare('INSERT OR IGNORE INTO feed(id,body,at,image) VALUES(?,?,?,?)')->execute([$id,$text,(int)($m['time']??0)?:time(),$img]);return true;}
