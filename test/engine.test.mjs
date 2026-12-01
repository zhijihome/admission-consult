import { newRoom, applyOp, currentNode } from '../src/store.ts';
import { NODES, START_NODE } from '../src/questions.ts';

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('FAIL', msg); } else console.log('ok', msg); };

// 1. linear happy path: scholarshipUni -> scholarshipMasters -> scholarshipCoverage
let s = newRoom('TESTROOM', 'Host');
ok(currentNode(s) === 'scholarshipUni', 'start=scholarshipUni');
s = applyOp(s, { t: 'answer', nodeId: 'scholarshipUni', optionKey: 'yes', by: 'H' });
ok(currentNode(s) === 'scholarshipMasters', 'yes->scholarshipMasters');
s = applyOp(s, { t: 'answer', nodeId: 'scholarshipMasters', optionKey: 'yes', by: 'H' });
ok(currentNode(s) === 'scholarshipCoverage', 'yes->scholarshipCoverage');
ok(s.path.join('>') === 'scholarshipUni>scholarshipMasters>scholarshipCoverage', 'path walk');

// 2. interview branch: interviewFormat none skips interviewPrep -> supervisor
s = applyOp(s, { t: 'answer', nodeId: 'scholarshipCoverage', optionKey: 'details', by: 'H' });
ok(currentNode(s) === 'interviewFormat', 'details->interviewFormat');
s = applyOp(s, { t: 'answer', nodeId: 'interviewFormat', optionKey: 'none', by: 'H' });
ok(currentNode(s) === 'supervisor', 'no interview skips prep -> supervisor');
ok(!s.path.includes('interviewPrep'), 'interviewPrep not on path');

// 3. online interview goes through interviewPrep
let s2 = newRoom('T2', 'H');
for (const [n, o] of [['scholarshipUni','yes'],['scholarshipMasters','yes'],['scholarshipCoverage','details'],['interviewFormat','online']])
  s2 = applyOp(s2, { t: 'answer', nodeId: n, optionKey: o, by: 'H' });
ok(currentNode(s2) === 'interviewPrep', 'online->interviewPrep');

// 4. change earlier answer prunes stale answers
s2 = applyOp(s2, { t: 'answer', nodeId: 'interviewFormat', optionKey: 'none', by: 'H' });
ok(currentNode(s2) === 'supervisor', 'changed to none -> supervisor');
ok(!s2.answers['interviewPrep'], 'interviewPrep answer pruned after branch change');

// 5. full walk to completion
let s3 = newRoom('T3', 'H');
for (const [n, o] of [
  ['scholarshipUni','yes'],['scholarshipMasters','yes'],['scholarshipCoverage','details'],
  ['interviewFormat','online'],['interviewPrep','typical'],['supervisor','before'],
  ['brochures','obtained'],['visaDuration','ok'],['phdDuration','early'],
  ['languageConfirm','yes'],['internshipCredit','yes'],['classIntegration','same'],
  ['careerSupport','yes'],
]) s3 = applyOp(s3, { t: 'answer', nodeId: n, optionKey: o, by: 'H' });
ok(s3.done === true, 'flow completes at careerSupport->complete');
ok(s3.path.length === 13, `all 13 nodes on path (got ${s3.path.length})`);

// 6. quote before answer is kept and preserved
let s4 = newRoom('T4', 'H');
s4 = applyOp(s4, { t: 'field', nodeId: 'scholarshipUni', field: 'quote', value: '校内奖学金每年2万', by: 'G' });
ok(currentNode(s4) === 'scholarshipUni', 'quote does not advance');
s4 = applyOp(s4, { t: 'answer', nodeId: 'scholarshipUni', optionKey: 'yes', by: 'H' });
ok(s4.answers['scholarshipUni'].quote === '校内奖学金每年2万', 'quote preserved after answer');

// 7. back/fwd navigation
let s5 = newRoom('T5', 'H');
s5 = applyOp(s5, { t: 'answer', nodeId: 'scholarshipUni', optionKey: 'yes', by: 'H' });
s5 = applyOp(s5, { t: 'back', by: 'H' });
ok(currentNode(s5) === 'scholarshipUni', 'back to scholarshipUni');
s5 = applyOp(s5, { t: 'fwd', by: 'H' });
ok(currentNode(s5) === 'scholarshipMasters', 'fwd to scholarshipMasters');

// 8. sanity: count, options, valid nexts, reachability from START_NODE
ok(NODES.length === 13, '13 nodes');
ok(NODES.every((n) => n.options.length >= 2), 'every node has >=2 options');
ok(NODES.every((n) => n.options.every((o) => o.next === 'complete' || NODES.some((x) => x.id === o.next))), 'every option.next resolves');
const reach = new Set([START_NODE]);
let changed = true;
while (changed) {
  changed = false;
  for (const id of [...reach]) for (const o of NODES.find((n) => n.id === id)?.options ?? []) {
    if (o.next !== 'complete' && !reach.has(o.next)) { reach.add(o.next); changed = true; }
  }
}
ok(reach.size === 13, `all nodes reachable from start (got ${reach.size})`);
ok(NODES.every((n) => n.zh && n.ru && n.hintZh && n.hintRu), 'every node has zh+ru question and hints');
ok(NODES.every((n) => n.options.every((o) => o.zh && o.ru)), 'every option has zh+ru label');

console.log(fails ? `FAILURES: ${fails}` : 'ALL PASS');
process.exit(fails ? 1 : 0);
