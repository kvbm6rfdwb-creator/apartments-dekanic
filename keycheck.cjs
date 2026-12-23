const h=require('crypto').createHash('sha256').update((process.env.GOOGLE_PLACES_API_KEY||'').trim()).digest('hex');
console.log('KEYCHECK saved key is the old leaked key: '+(h==='9c5f1fc2a3fabbe36ce896d1cb5514fe9c12c67dcebe25b8fe3649784e1e0851'?'YES':'NO'));
