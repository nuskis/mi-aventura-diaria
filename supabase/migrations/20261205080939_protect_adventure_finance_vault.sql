-- Protección para validar en la instancia aislada antes de habilitar migraciones de Dinero.
create or replace function public.guard_adventure_finance_vault()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if old.data ? 'financeVault' and not (new.data ? 'financeVault') then
      raise exception using errcode = '23514', message = 'Se debe conservar el sobre financiero';
    end if;
  end if;
  if new.data ? 'financeVault' then
    if new.data ? 'finance'
      or (new.data -> 'financeVault' ->> 'format') is distinct from 'adventure-encrypted'
      or (new.data -> 'financeVault' -> 'version') is distinct from '1'::jsonb
      or pg_catalog.jsonb_typeof(new.data -> 'financeVault' -> 'salt') is distinct from 'array'
      or pg_catalog.jsonb_typeof(new.data -> 'financeVault' -> 'iv') is distinct from 'array'
      or pg_catalog.jsonb_typeof(new.data -> 'financeVault' -> 'ciphertext') is distinct from 'array' then
      raise exception using errcode = '23514', message = 'Sobre financiero incompatible';
    end if;
    if pg_catalog.jsonb_array_length(new.data -> 'financeVault' -> 'salt') <> 16
      or pg_catalog.jsonb_array_length(new.data -> 'financeVault' -> 'iv') <> 12
      or pg_catalog.jsonb_array_length(new.data -> 'financeVault' -> 'ciphertext') < 16 then
      raise exception using errcode = '23514', message = 'Sobre financiero incompleto';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_adventure_finance_vault() from public, anon, authenticated;
create trigger adventure_finance_vault_guard
before insert or update of data on public.adventure_state
for each row execute function public.guard_adventure_finance_vault();
