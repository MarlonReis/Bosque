export function cents(s:string){
 if(!/^\d{1,24}(?:\.\d{1,2})?$/.test(s))return null
 const [whole,frac='']=s.split('.')
 return BigInt(whole)*100n+BigInt(frac.padEnd(2,'0'))
}

export function money(v:bigint){
 return 'R$ '+(v/100n).toLocaleString('pt-BR')+','+String(v%100n).padStart(2,'0')
}
