alter table products add column if not exists images text[] not null default '{}';

update products
set images = array[image]
where cardinality(images) = 0 and image is not null and image <> '';
