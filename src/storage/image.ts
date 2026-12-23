export type ImagePayload={mime:string;base64:string};
export async function readPhoto(file:File):Promise<ImagePayload>{
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>2000000)throw new Error("Scegli JPEG, PNG o WebP fino a 2 MB.");
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error("Impossibile leggere l'immagine."));reader.onload=()=>resolve({mime:file.type,base64:String(reader.result).split(",")[1]});reader.readAsDataURL(file);});
}
