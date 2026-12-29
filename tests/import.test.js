const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parseCSV,importRoster}=require('../src/import');
const csv='Name,Tier,Patron Status,Pledge Amount,Lifetime Amount,Currency,Charge Frequency,User ID\n';

test('accepts Excel BOM, quoted commas, newlines and escaped quotes',()=>{
  assert.deepEqual(parseCSV('\uFEFFName,Tier\r\n"A, ""B""","One\nTwo"\r\n'),[['Name','Tier'],['A, "B"','One\nTwo']]);
});
test('orders by monthly amount, with lifetime paid breaking ties',()=>{
  const text=csv+'A,New tier,Active patron,12,40,USD,monthly,1\nB,New tier,Active patron,144,60,USD,annual,2\nC,Old,Former patron,30,500,USD,monthly,3\nD,,Active patron,3,20,USD,monthly,4';
  const groups=importRoster(text).groups;
  assert.deepEqual(groups.map(g=>[g.label,g.names]),[['New',['B','A']],['Patrons',['D']],['Also with thanks to...',['C']]]);
  assert.deepEqual(importRoster(text,'lifetime').groups[0].names,['C']);
});
test('combines a named tier across pledge amounts and annual discounts without dropping members',()=>{
  const text=csv+'A,Premium,Active patron,12,40,USD,monthly,1\nB,Zine,Active patron,7,60,USD,monthly,2\nC,Zine Tier,Active patron,48,500,USD,annual,3\nD, zine ,Active patron,5,20,USD,monthly,4\nE,Ink,Active patron,6,20,USD,monthly,5';
  assert.deepEqual(importRoster(text).groups.map(g=>[g.label,g.names]),[
    ['Premium',['A']],['Zine',['B','D','C']],['Ink',['E']]
  ]);
  assert.deepEqual(importRoster(text,'lifetime').groups.map(g=>g.names),[['C'],['B','A','D','E']]);
});
test('preserves separate named tiers with the same contribution and highlights both',()=>{
  const groups=importRoster('Name,Tier,Pledge Amount\nOne,Ink,9\nTwo,Paper,9\nThree,Gum,4').groups;
  assert.deepEqual(groups.map(g=>[g.label,g.featured]),[['Ink',true],['Paper',true],['Gum',false]]);
});
test('rejects malformed or ambiguous imports',()=>{
  for(const text of ['Name,Tier\nA,Premium','Name,Pledge Amount\n"A,3','Name,Pledge Amount\nA,wrong','Name,Pledge Amount\n,7','Name,Pledge Amount\nA,2,extra','Name,Pledge Amount,Currency\nA,5,USD\nB,5,EUR',csv+'A,T,Active patron,4,1,USD,weekly,1']) assert.throws(()=>importRoster(text));
});
test('deduplicates identical IDs and rejects conflicts',()=>{
  const row='A,T,Active patron,7,2,USD,monthly,1';
  assert.equal(importRoster(csv+row+'\n'+row).duplicates,1);
  assert.throws(()=>importRoster(csv+row+'\n'+row.replace('A,T','B,T')));
});
test('works with free members only and missing optional headers',()=>{
  assert.deepEqual(importRoster('Name,Pledge Amount\nZ,0\nA,').groups[0].names,['A','Z']);
});
