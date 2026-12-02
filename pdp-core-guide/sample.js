const GuideSamples = (() => {
  const chosen = {
    'electric bicycle':['engine','speed'], 'dress shirt':['size','size-system','color','gender'],
    'chair cover':['material','closure','accessory'], 'replacement pool filter cartridge':['consumable','compatibility'],
    'fishing kayak':['vehicle-seats','length','load'], 'log lifting tongs':['static-load','dynamic-load','jaw'],
    'area rug':['pile','backing','length'], 'chafing dish set':['contents','capacity','care'],
    'utility cart':['load','shelves','wheels'], 'portable air conditioner':['cooling','voltage','noise'],
    'pallet fork extension':['size-extension','accessory','load'], 'camping tent':['occupancy','water-resistance','width'],
    'ice cream machine':['production','capacity','voltage'], 'ride on dump truck':['age','battery','color']
  };
  function technical(f) {
    const number = /^[-+]?\d+(?:\.\d+)?$/;
    const range = /^(\d+(?:\.\d+)?)–(\d+(?:\.\d+)?)$/;
    const raw = f.example;
    const property = {'@type':'PropertyValue',propertyID:f.key,name:f.label || f.name};
    const bounds = raw.match(range);
    if (bounds) { property.minValue=Number(bounds[1]); property.maxValue=Number(bounds[2]); }
    else if(number.test(raw)) property.value=Number(raw);
    else if(f.format==='布尔') property.value=raw==='true';
    else property.value=raw;
    if (f.unit && f.unit!=='依含义') property.unitText=f.unit;
    return property;
  }
  function create(term,entry,fields) {
    if(entry[5]!=='商品') return null;
    const type=entry[1].split('（')[0];
    const link='https://example.com/products/'+encodeURIComponent(term.trim().replaceAll(' ','-'));
    const p={'@context':'https://schema.org','@type':type,'@id':link+'#product',name:'Example '+term,sku:'DEMO-001',image:'https://example.com/images/demo.jpg',offers:{'@type':'Offer',url:link,price:'29.99',priceCurrency:'USD',availability:'https://schema.org/InStock'}};
    const propertyIds=chosen[term] || [...entry[3].filter(k=>fields[k].group==='技术规格'), ...entry[3]].filter((k,i,a)=>a.indexOf(k)===i);
    let n=0;
    for (const k of propertyIds) {
      if(!entry[3].includes(k) || n>=4) continue;
      const f=fields[k];
      if(f.group==='技术规格') (p.additionalProperty ||= []).push(technical(f));
      else if(['color','pattern','material'].includes(k)) p[k]=f.example;
      else if(k==='size' || k==='size-system') p.size={'@type':'SizeSpecification',name:'M',...(entry[3].includes('size-system')?{sizeSystem:'https://schema.org/WearableSizeSystemUS'}:{})};
      else if(['width','depth','height','weight','length'].includes(k)){
        const measure={'@type':'QuantitativeValue',value:Number(f.example),unitText:f.unit};
        if(k==='length') p.hasMeasurement={...measure,name:'Overall length'}; else p[k]=measure;
      } else if(k==='engine') p.vehicleEngine={'@type':'EngineSpecification',engineType:'Electric'};
      else if(k==='speed') p.speed={'@type':'QuantitativeValue',minValue:0,maxValue:15,unitText:'mph'};
      else if(k==='vehicle-seats') p.vehicleSeatingCapacity=2;
      else if(k==='accessory' || k==='consumable') p[k==='accessory'?'isAccessoryOrSparePartFor':'isConsumableFor']={'@type':'Product','@id':'https://example.com/products/compatible-host#product',name:'Example compatible host'};
      else if(k==='age' || k==='gender') {
        p.audience ||= {'@type':'PeopleAudience'};
        if(k==='age') p.audience.suggestedAge={'@type':'QuantitativeValue',minValue:3,maxValue:8,unitText:'years'};
        else p.audience.suggestedGender='unisex';
      } else continue;
      n++;
    }
    return p;
  }
  return {chosen,create};
})();
if(typeof module!=='undefined') module.exports=GuideSamples;
