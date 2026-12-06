// DUSAL-inspired shareable configuration, restricted to real catalog variants.
export function encodeSelection(product,variant){return new URLSearchParams({product:product.id,...(variant?{variant:variant.id}:{})}).toString()}
export function decodeSelection(search,products){const q=new URLSearchParams(search);const product=products.find(p=>p.id===q.get('product'));if(!product)return null;const variant=product.variants.find(v=>v.id===q.get('variant')&&v.stock>0);return {product:product.id,variant:variant?.id??null}}
export function savedKey(product,variant){return product.id+':'+(variant?.id??'')}
