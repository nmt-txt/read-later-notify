use db_notification;
create table IF NOT EXISTS db_notification (
	id            integer      not null AUTO_INCREMENT primary key, 
    user_id       varchar(108) not null,
    notify_detail text         not null,
	notify_at     datetime     not null,
    notified      boolean      default false,
    created_at    datetime     not null default current_timestamp,
    updated_at    datetime     not null default current_timestamp on update current_timestamp
);
