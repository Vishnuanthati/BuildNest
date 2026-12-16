begin;

alter table public.properties
  add column if not exists purpose text not null default 'Buy' check (purpose in ('Buy', 'Rent')),
  add column if not exists facing text check (facing in ('North', 'East', 'South', 'West', 'North-East', 'North-West', 'South-East', 'South-West')),
  add column if not exists furnishing_status text check (furnishing_status in ('Fully furnished', 'Semi-furnished', 'Unfurnished', 'Not Applicable')),
  add column if not exists construction_status text check (construction_status in ('Ready to move', 'Under construction', 'Upcoming', 'Land / Plot')),
  add column if not exists property_age text check (property_age in ('New', '1-5 years', '5-10 years', '10+ years', 'Unknown')),
  add column if not exists bedrooms integer check (bedrooms >= 0),
  add column if not exists bathrooms integer check (bathrooms >= 0),
  add column if not exists balconies integer check (balconies >= 0),
  add column if not exists floors integer check (floors >= 0),
  add column if not exists floor_preference text check (floor_preference in ('Ground floor', 'Lower floor', 'Middle floor', 'Higher floor', 'Not Applicable')),
  add column if not exists ownership_type text check (ownership_type in ('Freehold', 'Leasehold', 'Unknown')),
  add column if not exists listed_by text check (listed_by in ('Owner', 'Builder', 'Agent')),
  add column if not exists parking_type text check (parking_type in ('Two-wheeler', 'Car', 'Covered', 'Open', 'None')),
  add column if not exists parking_capacity integer not null default 0 check (parking_capacity >= 0),
  add column if not exists road_width_ft numeric check (road_width_ft >= 0),
  add column if not exists plot_width_ft numeric check (plot_width_ft >= 0),
  add column if not exists plot_depth_ft numeric check (plot_depth_ft >= 0),
  add column if not exists built_up_area numeric check (built_up_area >= 0),
  add column if not exists price_per_sqft numeric check (price_per_sqft >= 0),
  add column if not exists corner_plot boolean,
  add column if not exists land_use text check (land_use in ('Residential', 'Commercial', 'Mixed use')),
  add column if not exists private_garden boolean,
  add column if not exists private_pool boolean,
  add column if not exists lift_available boolean,
  add column if not exists gated_community boolean,
  add column if not exists power_backup boolean,
  add column if not exists seating_capacity integer check (seating_capacity >= 0),
  add column if not exists meeting_rooms boolean,
  add column if not exists internet_available boolean,
  add column if not exists access_24_7 boolean,
  add column if not exists distance_workplace_km numeric check (distance_workplace_km >= 0),
  add column if not exists distance_metro_km numeric check (distance_metro_km >= 0),
  add column if not exists distance_airport_km numeric check (distance_airport_km >= 0),
  add column if not exists nearby_schools boolean,
  add column if not exists nearby_hospitals boolean,
  add column if not exists nearby_malls boolean,
  add column if not exists public_transport text check (public_transport in ('Metro & Bus', 'Bus', 'Auto / Cab Only', 'Limited', 'Unknown')),
  add column if not exists water_supply text check (water_supply in ('Municipal', 'Borewell', 'Both', 'Tanker', 'Unknown')),
  add column if not exists approval_authority text check (approval_authority in ('HMDA', 'GHMC', 'DTCP', 'Other', 'Unknown')),
  add column if not exists rera_registered boolean,
  add column if not exists building_permit_status text check (building_permit_status in ('Verified', 'Pending', 'Unknown')),
  add column if not exists encumbrance_status text check (encumbrance_status in ('Verified', 'Pending', 'Unknown')),
  add column if not exists loan_available boolean,
  add column if not exists litigation_status text check (litigation_status in ('No known disputes', 'Disputed', 'Unknown')),
  add column if not exists seller_id text,
  add column if not exists demo_seller_verified boolean default false,
  add column if not exists vastu_compliant boolean,
  add column if not exists flood_risk text check (flood_risk in ('Low', 'Medium', 'High', 'Unknown')),
  add column if not exists noise_level text check (noise_level in ('Low', 'Medium', 'High', 'Unknown')),
  add column if not exists air_quality text check (air_quality in ('Good', 'Moderate', 'Poor', 'Unknown')),
  add column if not exists natural_lighting text check (natural_lighting in ('Low', 'Moderate', 'High', 'Unknown')),
  add column if not exists ventilation text check (ventilation in ('Basic', 'Moderate', 'Excellent', 'Unknown')),
  add column if not exists future_expansion text check (future_expansion in ('Yes', 'No', 'Unknown')),
  add column if not exists monthly_maintenance numeric default 0 check (monthly_maintenance >= 0),
  add column if not exists estimated_rental_income numeric default 0 check (estimated_rental_income >= 0),
  add column if not exists registration_extra_cost numeric default 0 check (registration_extra_cost >= 0),
  add column if not exists construction_feasibility text check (construction_feasibility in ('Suitable', 'Needs Review', 'Not Suitable', 'Unknown')),
  add column if not exists negotiable boolean default false,
  add column if not exists virtual_tour_url text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

create index if not exists idx_properties_kind_purpose
  on public.properties (kind, purpose, status);

create index if not exists idx_properties_locality
  on public.properties (locality, district);

create index if not exists idx_properties_price_area
  on public.properties (price, area);

create index if not exists idx_properties_sample
  on public.properties (sample, publication);

commit;
