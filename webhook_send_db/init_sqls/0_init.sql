use webhook_configuration;
create table IF NOT EXISTS webhook_configuration (
    user_id     varchar(108) not null primary key,
    url         text         not null,
    created_at  datetime    not null default current_timestamp,
    updated_at  datetime    not null default current_timestamp on update current_timestamp
);
