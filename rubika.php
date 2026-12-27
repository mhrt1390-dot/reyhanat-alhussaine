<?php // دریافت دوره‌ای پیام‌ها با Cron. فقط از خط فرمان: php rubika.php
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require __DIR__.'/rubika_lib.php';
if(env('RUBIKA_TOKEN')==='') exit("RUBIKA_TOKEN در rh_private/.env نیست\n");
$dir=dirname(__DIR__).'/rh_private';
$db=new PDO("sqlite:$dir/db.sqlite",null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$db->exec('PRAGMA busy_timeout=4000');feed_table($db);
$f="$dir/rubika.offset";$off=is_file($f)?trim(file_get_contents($f)):'';
$d=rubika('getUpdates',['limit'=>50]+($off!==''?['offset_id'=>$off]:[]));
if($d===null) exit("پاسخی از روبیکا دریافت نشد\n");
$n=0;foreach($d['updates']??[] as $u){if(env('RUBIKA_CHAT_ID')==='') echo 'chat_id: '.($u['chat_id']??'')."\n";elseif(save_update($db,$u)) $n++;}
if(env('RUBIKA_CHAT_ID')!==''&&!empty($d['next_offset_id'])) file_put_contents($f,$d['next_offset_id']);
echo count($d['updates']??[])." رویداد، $n پیام ذخیره شد\n";
