const groups = [
  ['Water Purifiers','RO purifier'],
  ['Water Purifiers','UV purifier'],
  ['Water Dispensers','water dispenser'],
  ['Pumps','booster pump'],
  ['Filters','water filter cartridge'],
  ['Spare Parts','water purifier spare part']
];
const names = [
  ['AquaPure RO 7 Stage','RO purifier'],['AquaPure Copper Plus','RO purifier'],['AquaPure UV Shield','UV purifier'],['AquaPure Alkaline Max','RO purifier'],['AquaPure Compact 8L','RO purifier'],['AquaPure Smart Flow','RO purifier'],['AquaPure Mineral Pro','RO purifier'],['AquaPure Wall Mount','RO purifier'],['AquaPure Classic 6L','RO purifier'],['AquaPure Premium 10L','RO purifier'],
  ['Hot & Cold Dispenser','water dispenser'],['Tabletop Dispenser','water dispenser'],['Bottom Load Dispenser','water dispenser'],['Stainless Steel Dispenser','water dispenser'],['Office Water Cooler','water dispenser'],['Compact Water Cooler','water dispenser'],['Bottleless Dispenser','water dispenser'],['Floor Standing Dispenser','water dispenser'],['Manual Water Dispenser','water dispenser'],['Touchless Dispenser','water dispenser'],
  ['Domestic Booster Pump','booster pump'],['High Pressure Pump 100 GPD','booster pump'],['High Pressure Pump  booster 200 GPD','booster pump'],['Self Priming Pump','booster pump'],['Silent Booster Pump','booster pump'],['Mini Pressure Pump','booster pump'],['Commercial RO Pump','booster pump'],['Diaphragm Pump','booster pump'],['Auto Cutoff Pump','booster pump'],['Heavy Duty Pump','booster pump'],
  ['Sediment Filter 10 inch','water filter cartridge'],['Carbon Filter Block','water filter cartridge'],['Inline Sediment Filter','water filter cartridge'],['UF Membrane Filter','water filter cartridge'],['RO Membrane 75 GPD','water filter cartridge'],['RO Membrane 100 GPD','water filter cartridge'],['Post Carbon Filter','water filter cartridge'],['Mineral Cartridge','water filter cartridge'],['Alkaline Cartridge','water filter cartridge'],['Iron Removal Filter','water filter cartridge'],
  ['Filter Housing 10 inch','water purifier spare part'],['RO Faucet Chrome','water purifier spare part'],['Float Valve','water purifier spare part'],['SMPS Power Adapter','water purifier spare part'],['TDS Controller','water purifier spare part'],['Flow Restrictor','water purifier spare part'],['Solenoid Valve','water purifier spare part'],['Pipe Set 1/4 inch','water purifier spare part'],['Leakage Sensor','water purifier spare part'],['Storage Tank 8L','water purifier spare part']
];
export const products = names.map(([name,kind],i)=>({
  id:`aquapure-${String(i+1).padStart(3,'0')}`, name, category:groups.find(g=>g[1]===kind)[0],
  description:`Reliable ${kind.toLowerCase()} designed for dependable water care. Check compatibility and installation requirements before purchase.`,
  retailPrice: 499 + (i*137)%12501, dealerPrice: Math.round((499 + (i*137)%12501)*0.78), stock: 8+(i%35), active:true, imageUrl:''
}));
