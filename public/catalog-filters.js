(function(root){
 const core=typeof module!=='undefined'?require('./storefront-core'):root.AdvanStore;
 const normalize=value=>String(value??'').trim().toUpperCase();
 function sizes(product){const values=product.sizePairs?.length?product.sizePairs.map(row=>row.ar):product.sizes?.length?product.sizes:product.recommendation?.sizes||[];return [...new Set(values.map(normalize).filter(Boolean))];}
 function capabilities(category,products=[]){
  const name=String(category?.name||'').toLowerCase();
  const apparel=/zapatill|calzado|ropa|indumentaria|remera|camiseta|short|pantal[oó]n|falda|calza|buzo|campera|media/.test(name)||category?.recommendationType==='shoes';
  const rackets=name==='paletas'||category?.recommendationType==='racket';
  return {size:typeof category?.filterBySize==='boolean'?category.filterBySize:apparel||products.some(p=>sizes(p).length),gender:typeof category?.filterByGender==='boolean'?category.filterByGender:apparel||rackets||products.some(p=>['male','female','unisex'].includes(p.gender))};
 }
 function matchesGender(product,gender){return !gender||product.gender===gender||gender!=='unisex'&&product.gender==='unisex';}
 function matches(product,{size='',gender='',system='AR'}={}){return core.matchesSize(product,size,system)&&matchesGender(product,gender);}
 function sizeOptions(products,gender=''){return [...new Set(products.filter(p=>matchesGender(p,gender)).flatMap(sizes))].sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));}
 const api={sizes,capabilities,matches,sizeOptions};if(typeof module!=='undefined')module.exports=api;else root.AdvanCatalogFilters=api;
})(typeof globalThis!=='undefined'?globalThis:this);
