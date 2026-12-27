<?php // هر فایلی که در این پوشه‌ها بگذارید خودکار در سایت دیده می‌شود
header('Content-Type: application/json; charset=utf-8'); header('X-Content-Type-Options: nosniff');
$out=[];
foreach(['gallery'=>'jpg|jpeg|png|webp','clips'=>'mp4|webm','audio'=>'mp3|m4a','home'=>'jpg|jpeg|png|webp','pdf'=>'pdf','books'=>'pdf','qr'=>'jpg|jpeg|png|webp','logo'=>'jpg|jpeg|png|webp','shorts'=>'mp4|webm'] as $dir=>$ext){
  $files=[]; foreach(glob(__DIR__."/uploads/$dir/*")?:[] as $p) if(is_file($p)&&preg_match("/\\.($ext)$/i",$p)) $files[$p]=filemtime($p);
  arsort($files);
  $out[$dir]=array_map(function($p){$a=explode('/',$p);return end($a);},array_keys($files));
}
echo json_encode($out,JSON_UNESCAPED_UNICODE);
