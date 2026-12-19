const {test}=require('node:test');const assert=require('node:assert/strict');
const {canonicalModel:c}=require('../site/assets/model-names.js');
const same=(name,list)=>{for(const raw of list)assert.equal(c(raw),name,raw);};

test('owner examples and common iPhone shorthand',()=>{
 same('iPhone 11',['ip 11','ip11','IP 11','iPhone 11','11','2 ip 11','tow ip 11','ip, 11','ip[ 11','phone 11']);
 same('iPhone 13',['ip 13','ip13','13','i phone 13']);
 same('iPhone 13 Pro Max',['ip 13 pm','ip13pm','13pm','13 pmx','IP 13 pro mex','ip 13 p m','iPhone 13 Pro Max']);
 same('iPhone 14 Pro Max',['ip14mx','ip 14 mp','14 promax','iPhone14ProMax','ip 14pmx']);
 same('iPhone 12 Pro',['ip12p','ip 12 pro nibe','I Phone 12pro']);
 same('iPhone 16 Plus',['ip16pl','ip 16+','ikp16pl','up16pl','IP 16 plus (128 GB) BLK']);
 same('iPhone 13 mini',['ip 13m','ip13mi','ip13mn','13mini'],'"m" means mini (owner)');
 same('iPhone 12 mini',['ip mini 12','ip 12mmini']);
 same('iPhone 7 Plus',['ip7p','ip 7+']);same('iPhone 8 Plus',['ip 8 pius','8+']);
 same('iPhone XS Max',['ip xsm','xsmax','XS MAS','ipxsmx']);same('iPhone XR',['xr','ip xr','iPhone XR (LCD Replace)']);
 same('iPhone 16e',['ip16e','iphone 16 e','I Phone 16E']);same('iPhone SE',['ip se','se','ipse2']);
 same('iPhone 12',['ip 112','ip 12 reg']);
});

test('Samsung, Moto, REVVL, OnePlus, iPad and other devices',()=>{
 same('Galaxy S22 Ultra',['s22u','sam 22u','22ultra','s 22 ultra','samsung galaxy s 22 ultra']);
 same('Galaxy A14',['a14','sam 14','samsung a 14','A 14','a14 samsung']);
 same('Galaxy A03s',['a03s','S AO3S','sam 03s','Galaxy ao3s','a03 s']);same('Galaxy A32',['sam a325g','a32 5g']);
 same('Galaxy Note 20 Ultra',['n20u','note 20 uoltra','S NOTE 20 ULTRA']);same('Galaxy Z Fold 3',['z fold3','sam g fold 3','Zfold 3']);
 same('Galaxy Z Flip 3',['sam, Z 3 flip']);same('Galaxy Tab A9+',['tab a9 plus','a9+ tab','sam tab9+']);
 same('Moto G Play 2023',['moto g play 23','mpto g play2023','moto d play 2023 xt2271']);
 same('Moto G Stylus 2022',['xt2215 moto g stylus 2022','moto stylus 2215 (2022)']);same('Moto G Pure',['moto g puru']);
 same('REVVL 7',['ravel 7','rvl7','Revvl- 7']);same('REVVL V+',['revvle v+ 5g','revvl vplus 5g']);
 same('OnePlus Nord N200',['1+ n200','one + n200','op n200','N200']);
 same('iPad (9th gen)',['ipad 9gen','i pad 9th','IPA9','ipad9']);same('iPad Pro 12.9',['ipad 12.9 5gen','i pad Pro 12.9" 6th Gen (2022) A2436']);
 same('iPad (A16)',['iPad A16 (10th Gen)','iPad A16 (11th Gen)']);
 same('PlayStation 5',['ps5','ps 5','2 - PS5 HDI Port Repair','ps5 hdmi clean']);same('MacBook Air',['mac book air 13 inch','Macbook Air 2022']);
 same('HP laptop',['laptop HP','hp lptp','HP leptop']);same('Apple Watch Series 3',['apple watch series 3 42mm']);
});

test('several devices, junk and sales are kept in their own rows, never dropped',()=>{
 same('Multiple devices',['ip 11 and ip 12pm','ip13 nd ip11','12 pro and 11 pro max','ip11 ip13 ipxr','ip 11/ xr','IP12,IP SE','ip12+ipad 9th','2 phone']);
 same('Unknown',['12:00 PM','11:00 PM','1899-12-31T04:00:00.000Z','dont know','c','70']);
 same('Sales & accessories',['perfume','case','Rolex Copy Watch','ip 8 sell 190, one case free']);
 assert.equal(c(''),'');assert.equal(c('Aura'),'Aura','unrecognised names stay as typed');
});
