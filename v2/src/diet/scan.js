import { validBarcode } from '../../supabase/functions/diet/providers.mjs'

export async function scanBarcode(file) {
  if (!file || file.size>25000000) throw Error('Choisis une photo de moins de 25 Mo.')
  if (typeof BarcodeDetector !== 'undefined') {
    try {
      const [hit] = await new BarcodeDetector({formats:['ean_8','ean_13','upc_a','upc_e','itf']}).detect(file)
      if (validBarcode(hit?.rawValue)) return hit.rawValue
    } catch { /* Use the portable reader when a device lacks a format. */ }
  }
  const url=URL.createObjectURL(file)
  try {
    const { BrowserMultiFormatOneDReader }=await import('@zxing/browser')
    const reader=new BrowserMultiFormatOneDReader()
    // An unattached HTMLImageElement can leave decodeFromImageUrl pending in WebKit.
    const photo=new Image()
    photo.src=url
    await photo.decode()
    const canvas=document.createElement('canvas')
    const ratio=Math.min(1,2048/Math.max(photo.naturalWidth,photo.naturalHeight))
    canvas.width=Math.round(photo.naturalWidth*ratio)
    canvas.height=Math.round(photo.naturalHeight*ratio)
    canvas.getContext('2d').drawImage(photo,0,0,canvas.width,canvas.height)
    const result=reader.decodeFromCanvas(canvas)
    if (validBarcode(result.getText())) return result.getText()
  } catch { /* Same manual entry path for unsupported photos and unreadable codes. */ }
  finally { URL.revokeObjectURL(url) }
  throw Error('Code illisible. Reprends une photo nette ou saisis le numéro.')
}
