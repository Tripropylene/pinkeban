import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';

// Source files are concatenated into the Sites worker at build time, not ESM.
// Evaluate the production reconciliation function without any real database.
const context = { console };
vm.runInNewContext(
  readFileSync(new URL('../profiles.mjs', import.meta.url), 'utf8') +
    '\nthis.reconcileProfileLinks = reconcileProfileLinks;',
  context,
);

function fakeD1(database) {
  return {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async all() { return { results: database.prepare(sql).all(...args) }; },
            async run() { return { meta: { changes: database.prepare(sql).run(...args).changes } }; },
          };
        },
      };
    },
  };
}

test('legacy registrations are linked only on a unique exact three-field identity', async () => {
  const sql = new DatabaseSync(':memory:');
  sql.exec(`
    CREATE TABLE seats(group_id TEXT, visitor TEXT, nickname TEXT, wechat_id TEXT, english_name TEXT);
    CREATE TABLE student_profiles(
      visitor TEXT PRIMARY KEY, nickname TEXT, wechat_id TEXT, english_name TEXT,
      needs_review INTEGER, family_name TEXT, given_name TEXT
    );
    CREATE TABLE student_profile_links(visitor TEXT PRIMARY KEY, profile_visitor TEXT);
    INSERT INTO seats VALUES
      ('class1','oldA','小花','wx_a','Lily'),
      ('class2','oldA','小花','wx_a','Lily'),
      ('class3','oldB','小李','wx_b','Jack'),
      ('class4','shared','甲','wx_c','Alice'),
      ('class5','shared','乙','wx_d','Bob'),
      ('class6','oldC','小王','wx_c2','Kiki'),
      ('class7','oldD','小陈','wx_d2','Nina');
    INSERT INTO student_profiles VALUES
      ('newA','小花','wx_a','Lily',0,'Wang','Lily'),
      ('newB','小李','wx_b','Jack',1,NULL,NULL),
      ('newC','甲','wx_c','Alice',0,'Li','Alice'),
      ('newD','小王','wx_c2','Kiki',0,'Wang','Kiki'),
      ('duplicateC','别名','wx_c2','Kiki',0,'Wang','Kiki'),
      ('newE','小陈','wx_d2','Nina',0,'Chen','Nina');
    INSERT INTO student_profile_links VALUES ('oldD','newE');
  `);
  const db = fakeD1(sql);
  const preview = await context.reconcileProfileLinks(db);
  assert.equal(preview.eligible, 1);
  assert.equal(preview.registrations, 2);
  assert.equal(preview.linked, 0);
  const done = await context.reconcileProfileLinks(db, null, true);
  assert.equal(done.linked, 1);
  assert.deepEqual(sql.prepare('SELECT visitor,profile_visitor FROM student_profile_links ORDER BY visitor')
    .all().map(row => [row.visitor, row.profile_visitor]),
    [['oldA','newA'],['oldD','newE']]);
  assert.equal((await context.reconcileProfileLinks(db, null, true)).linked, 0);
  sql.close();
});
