begin;
select plan(5);

insert into public.activity_state (id, state)
values ('current', '{"schema":"pzkko.activity.v1"}'::jsonb);

select ok(
  has_table_privilege('anon', 'public.activity_state', 'select'),
  'anon can read the public activity snapshot'
);
select ok(
  not has_table_privilege('anon', 'public.activity_state', 'insert,update,delete'),
  'anon cannot write the public activity snapshot'
);
select ok(
  not has_table_privilege('authenticated', 'public.activity_state', 'insert,update,delete'),
  'authenticated cannot write the public activity snapshot'
);

set local role anon;
select results_eq(
  $$select state->>'schema' from public.activity_state where id = 'current'$$,
  array['pzkko.activity.v1'],
  'anon reads the current state'
);
select throws_ok(
  $$update public.activity_state set state = '{}'::jsonb where id = 'current'$$,
  '42501',
  null,
  'anon cannot change the current state'
);

select * from finish();
rollback;
