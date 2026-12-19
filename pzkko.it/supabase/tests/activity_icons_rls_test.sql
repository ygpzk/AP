begin;
select plan(8);

insert into public.activity_icons (id, data)
values ('0123456789abcdef', 'iVBORw0KGgo=');

select ok(
  has_table_privilege('anon', 'public.activity_icons', 'select'),
  'anon can read public activity icons'
);
select ok(
  not has_table_privilege('anon', 'public.activity_icons', 'insert,update,delete'),
  'anon cannot write activity icons'
);
select ok(
  not has_table_privilege('authenticated', 'public.activity_icons', 'select'),
  'authenticated does not receive the anon icon grant'
);
select throws_ok(
  $$insert into public.activity_icons (id, data) values ('not-an-icon', 'iVBORw0KGgo=')$$,
  '23514',
  null,
  'icon IDs match the PNG endpoint contract'
);

set local role anon;
select results_eq(
  $$select id from public.activity_icons$$,
  array['0123456789abcdef'],
  'anon reads only the public icon row'
);
select results_eq(
  $$select content_type from public.activity_icons$$,
  array['image/png'],
  'the public row is PNG'
);
select throws_ok(
  $$update public.activity_icons set data = 'AAAA' where id = '0123456789abcdef'$$,
  '42501',
  null,
  'anon cannot change an icon'
);
select ok(
  not has_table_privilege('authenticated', 'public.activity_icons', 'insert'),
  'authenticated cannot upload icons through the public role'
);

select * from finish();
rollback;
