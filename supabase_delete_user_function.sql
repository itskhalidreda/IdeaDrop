-- IdeaDrop: Supabase Account Deletion & 14-Day Grace Period
-- ========================================================
-- Copy and run this in your Supabase Dashboard > SQL Editor:

-- 1. Function for immediate user account deletion (called from in-app)
create or replace function delete_user()
returns void
language plpgsql
security definer
as $$
begin
  -- Delete all notes belonging to the user
  delete from public.notes where user_id = auth.uid();
  -- Permanently delete the user from Supabase Authentication
  delete from auth.users where id = auth.uid();
end;
$$;

-- Grant execution permission to authenticated users
grant execute on function public.delete_user() to authenticated;

-- 2. Function to purge accounts whose 14-day grace period has expired
create or replace function purge_expired_deleted_users()
returns void
language plpgsql
security definer
as $$
begin
  -- 1. Wipe notes for expired users
  delete from public.notes
  where user_id in (
    select id from auth.users
    where (raw_user_meta_data->>'is_pending_deletion')::boolean = true
      and (raw_user_meta_data->>'scheduled_deletion_at')::timestamptz <= now()
  );

  -- 2. Delete expired users from auth.users
  delete from auth.users
  where (raw_user_meta_data->>'is_pending_deletion')::boolean = true
    and (raw_user_meta_data->>'scheduled_deletion_at')::timestamptz <= now();
end;
$$;
