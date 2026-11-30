select strftime('%W', u.signup_date) as week, count(*) as users, count(e.user_id) as retained
from users u join events e on u.user_id = e.user_id
where e.event_date > u.signup_date and e.event_date < date(u.signup_date, '+7 days')
group by week
