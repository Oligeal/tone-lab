// A fresh selection invalidates older in-flight cover downloads.
export function albumPrint(paint){
 let generation=0;
 return (title,artist,url)=>{
  const token=++generation;
  paint(null,title,artist);
  if(!url)return;
  const cover=new Image();cover.crossOrigin='anonymous';
  cover.onload=()=>{
   if(token!==generation)return;
   paint(cover,title,artist);
   window.dispatchEvent(new Event('texture-loaded'));
  };
  cover.src=url;
 };
}
