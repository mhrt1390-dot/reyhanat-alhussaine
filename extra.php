<?php
$cfg=require __DIR__.'/config.php';
function site_data(){$s=file_get_contents(__DIR__.'/data.js');return json_decode(substr(rtrim(trim($s),';'),strpos($s,'{')),true);}
function http($url,$body,$json=true){$c=curl_init($url);curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>15,CURLOPT_POSTFIELDS=>$json?json_encode($body):http_build_query($body),CURLOPT_HTTPHEADER=>$json?['Content-Type: application/json','Accept: application/json']:[]]);return json_decode((string)curl_exec($c),true);}
function sms($to,$text){global $cfg;if($cfg['kavenegar']&&preg_match('/^09\d{9}$/',$to)) http("https://api.kavenegar.com/v1/{$cfg['kavenegar']}/sms/send.json",['receptor'=>$to,'message'=>$text,'sender'=>$cfg['sender']],false);}
function price($items,$code){$D=site_data();$sub=0;$list=[];$qty=[];
 foreach((array)$items as $i){$n=(int)($i['qty']??0);foreach($D['products'] as $p) if($p['id']==($i['id']??null)&&$n>0&&$n<100){$qty[$p['id']]=($qty[$p['id']]??0)+$n;if($qty[$p['id']]>$p['stock']) fail('موجودی کافی نیست');$sub+=$p['price']*$n;$list[]=['id'=>$p['id'],'qty'=>$n,'title'=>$p['title'].' '.mb_substr((string)($i['option']??''),0,30)];}}
 if(!$list) fail('سبد خالی است');$off=0;
 foreach($D['coupons'] as $c) if($c['code']===$code&&$c['isActive']&&$sub>=$c['minOrderAmount']) $off=min((int)round($sub*$c['discountPercent']/100),$c['maxDiscount']);
 $ship=$sub-$off>=$D['site']['freeShippingFrom']?0:$D['site']['shippingFee'];return [$list,$sub-$off+$ship];}
function paid($id,$ref){$o=q('SELECT * FROM orders WHERE id=?',[$id])->fetch();if(!$o||$o['status']=='canceled') return;q("UPDATE orders SET status='paid',payref=? WHERE id=?",[$ref,$id]);
 if(!q('UPDATE orders SET stocked=1 WHERE id=? AND stocked=0',[$id])->rowCount()) return;
 $f=fopen(__DIR__.'/data.js','c+');flock($f,LOCK_EX);$D=site_data();
 foreach(json_decode($o['raw'],true)?:[] as $i) foreach($D['products'] as &$p) if($p['id']==$i['id']) $p['stock']=max(0,$p['stock']-$i['qty']);unset($p);
 $out='window.SITE_DATA = '.json_encode(['rev'=>uniqid()]+array_diff_key($D,['rev'=>1])+[],JSON_UNESCAPED_UNICODE).";\n";ftruncate($f,0);rewind($f);fwrite($f,$out);fclose($f);
 sms($o['phone'],"پرداخت سفارش $id ثبت شد. ریحانة الحسین");}
function restock($o){$D=site_data();foreach(json_decode($o['raw'],true)?:[] as $i) foreach($D['products'] as &$p) if($p['id']==$i['id']) $p['stock']+=$i['qty'];unset($p);
 $D['rev']=uniqid();file_put_contents(__DIR__.'/data.js','window.SITE_DATA = '.json_encode($D,JSON_UNESCAPED_UNICODE).";\n",LOCK_EX);q('UPDATE orders SET stocked=0 WHERE id=?',[$o['id']]);}
function balance($uid){return (int)q('SELECT COALESCE(SUM(amount),0) s FROM wallet WHERE uid=?',[$uid])->fetch()['s'];}
