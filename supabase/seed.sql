-- Fictional records. No geographic coverage is asserted or seeded.
insert into public.properties(id,name,district,locality,kind,publication,price,area,sample,details) values
('11111111-1111-4111-8111-111111111111','Plot 24 · The Grove','Rangareddy','Hyderabad region','plot','published',7200000,2000,true,'{"width":40,"depth":50,"facing":"South","image":"/images/plot.svg","description":"Fictional sample, not offered for sale."}'),
('22222222-2222-4222-8222-222222222222','The Courtyard Villa','Rangareddy','Hyderabad region','villa','published',18500000,2600,true,'{"width":40,"depth":60,"facing":"East","construction":"Ready","bedrooms":3,"image":"/images/villa.svg","description":"Fictional villa sample."}') on conflict(id) do nothing;
-- Create accounts with Supabase Auth first. Bootstrap one administrator ONLY in SQL editor:
-- update public.profiles set is_admin=true where id='<your-auth-user-uuid>';
-- Approve real seller applications in the app; never grant roles via signup metadata.
