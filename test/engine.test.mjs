import { newRoom, applyOp, currentNode } from '../src/store.ts';
import { NODES } from '../src/questions.ts';

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('FAIL', msg); } else console.log('ok', msg); };

// 1. happy path: identity->same->intake->yes->work
let s = newRoom('TESTROOM', 'Host');
ok(currentNode(s) === 'identity', 'start=identity');
s = applyOp(s, { t: 'answer', nodeId: 'identity', optionKey: 'same', by: 'H' });
ok(currentNode(s) === 'intake', 'same->intake');
s = applyOp(s, { t: 'answer', nodeId: 'intake', optionKey: 'yes', by: 'H' });
ok(currentNode(s) === 'work', 'yes->work');
ok(s.path.join('>') === 'identity>intake>work', 'path walk');

// 2. branch change prunes stale answers
s = applyOp(s, { t: 'answer', nodeId: 'work', optionKey: 'all', by: 'H' });
ok(currentNode(s) === 'workSelf', 'all->workSelf');
s = applyOp(s, { t: 'answer', nodeId: 'workSelf', optionKey: 'yes', by: 'H' });
ok(currentNode(s) === 'background', 'workSelf yes->background');
// now change intake to no -> alternative; workSelf/background answers must be dropped
s = applyOp(s, { t: 'answer', nodeId: 'intake', optionKey: 'no', by: 'H' });
ok(currentNode(s) === 'alternative', 'intake no->alternative');
ok(!s.answers['workSelf'] && !s.answers['background'], 'stale answers pruned');
ok(s.answers['work'] === undefined, 'work answer pruned (off path)');

// 3. back/fwd/jump
s = applyOp(s, { t: 'back', by: 'H' });
ok(currentNode(s) === 'intake', 'back to intake');
s = applyOp(s, { t: 'fwd', by: 'H' });
ok(currentNode(s) === 'alternative', 'fwd to alternative');

// 4. full walk to completion via alternative route
s = applyOp(s, { t: 'answer', nodeId: 'alternative', optionKey: 'yes', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'graduation', optionKey: 'yes', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'language', optionKey: 'yes', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'scholarship', optionKey: 'yes', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'scholarshipWork', optionKey: 'scholarshipOnly', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'scholarshipOther', optionKey: 'yes', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'scholarshipAmount', optionKey: 'full', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'fees', optionKey: 'amount', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'campus', optionKey: 'songjiang', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'degree', optionKey: 'formal', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'internship', optionKey: 'guaranteed', by: 'H' });
s = applyOp(s, { t: 'answer', nodeId: 'written', optionKey: 'contact', by: 'H' });
ok(s.done === true, 'flow completes at written->complete');

// 5. field op on unanswered node keeps it unanswered but saves text
let s2 = newRoom('T2', 'H');
s2 = applyOp(s2, { t: 'field', nodeId: 'identity', field: 'quote', value: '老师说…', by: 'G' });
ok(currentNode(s2) === 'identity', 'quote does not advance');
ok(s2.answers['identity'].quote === '老师说…', 'quote saved pre-answer');
s2 = applyOp(s2, { t: 'answer', nodeId: 'identity', optionKey: 'same', by: 'H' });
ok(s2.answers['identity'].quote === '老师说…', 'quote preserved after answer');

// 6. off-path answer is a no-op (prevents path corruption); node/option sanity
const before = JSON.stringify(newRoom('X', 'H').answers);
for (const n of NODES) {
  const t2 = applyOp(newRoom('X', 'H'), { t: 'answer', nodeId: n.id, optionKey: n.options[0].key, by: 'H' });
  if (n.id !== 'identity' && JSON.stringify(t2.answers) !== '{}') {
    // only identity (path root) records on a fresh room
    if (n.id === 'identity') continue;
    fails++; console.log('FAIL off-path write', n.id);
  }
}
const allValidNext = NODES.every((n) => n.options.every((o) => o.next === 'complete' || NODES.some((x) => x.id === o.next)));
ok(allValidNext, 'every option.next resolves');
ok(NODES.every((n) => n.options.length >= 2), 'every node has >=2 options');
ok(NODES.length === 27, '27 nodes');
ok(before === '{}', 'fresh room has no answers');
console.log(fails ? `FAILURES: ${fails}` : 'ALL PASS');





