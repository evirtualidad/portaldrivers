# Database Schema

## users

- id uuid primary key
- email text unique
- phone text
- role text
- full_name text
- status text
- created_at timestamp
- updated_at timestamp

## cities

- id uuid primary key
- name text
- status text
- created_at timestamp

## fleets

- id uuid primary key
- city_id uuid references cities(id) como referencia principal de compatibilidad
- name text
- supervisor_id uuid references users(id)
- status text
- created_at timestamp

## candidates

- id uuid primary key
- user_id uuid references users(id)
- city_id uuid references cities(id)
- fleet_id uuid references fleets(id)
- full_name text
- dni text unique
- phone text unique
- email text
- license_number text unique
- vehicle_plate text unique
- vehicle_type text
- current_status text
- previous_fleet_id uuid references fleets(id)
- previous_fleet_exit_date date
- can_change_fleet boolean
- created_at timestamp
- updated_at timestamp

## candidate_documents

- id uuid primary key
- candidate_id uuid references candidates(id)
- document_type text
- file_url text
- status text
- rejection_reason text
- reviewed_by uuid references users(id)
- reviewed_at timestamp
- created_at timestamp

## internal_requests

- id uuid primary key
- candidate_id uuid references candidates(id)
- requested_by uuid references users(id)
- request_type text
- current_status text
- description text
- admin_response text
- resolved_by uuid references users(id)
- resolved_at timestamp
- created_at timestamp

## candidate_status_history

- id uuid primary key
- candidate_id uuid references candidates(id)
- previous_status text
- new_status text
- changed_by uuid references users(id)
- comment text
- created_at timestamp

## audit_logs

- id uuid primary key
- user_id uuid references users(id)
- action text
- entity_type text
- entity_id uuid
- metadata jsonb
- created_at timestamp

## fleet_cities

- fleet_id uuid references fleets(id)
- city_id uuid references cities(id)
- created_at timestamp
- primary key (fleet_id, city_id)
