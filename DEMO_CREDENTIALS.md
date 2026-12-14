DEMO CREDENTIALS
(Demo data from the Laravel API: run "php artisan migrate:fresh --seed --seeder=DemoSeeder" in evaluations-backend. Sign in at /login)

ADMINISTRATOR
  admin@demo.edu                demo

DEPARTMENT HEADS
  ICT                      head.ict@demo.edu     demo
  Business and Finance     head.bf@demo.edu      demo

TRAINERS (password for all: demo)
  trainer1@demo.edu    Eskadmas Melaku   ICT                    Full-time   TVET, Degree
  trainer2@demo.edu    Taye A            ICT                    Part-time   TVET, Degree   (showcase trainer, top performer)
  trainer3@demo.edu    Teshale           Business and Finance   Full-time   TVET, Degree
  trainer4@demo.edu    Shegaw            Business and Finance   Full-time   TVET
  trainer5@demo.edu    Gashaw            Business and Finance   Part-time   TVET
  trainer6@demo.edu    Yosef             ICT                    Full-time   TVET, Degree, Masters
  trainer7@demo.edu    Demelash          ICT                    Full-time   TVET, Degree
  trainer8@demo.edu    Sisay             Business and Finance   Full-time   TVET, Masters
  trainer9@demo.edu    Tesfaye           ICT                    Part-time   TVET
  trainer10@demo.edu   Mulugeta          Business and Finance   Full-time   TVET, Degree
  trainer11@demo.edu   Getachew          ICT                    Full-time   TVET, Degree, Masters
  trainer12@demo.edu   Bekele            Business and Finance   Part-time   TVET

STUDENT LOGINS (one shared login per program and department; password is <username>-2026)
A student can only evaluate trainers of the program and department of their login.
  tvet-ict       tvet-ict-2026
  tvet-bf        tvet-bf-2026
  degree-ict     degree-ict-2026
  degree-bf      degree-bf-2026
  masters-ict    masters-ict-2026
  masters-bf     masters-bf-2026

SHOWCASE DATA: Taye A (trainer2@demo.edu)
  Students: 15 TVET (12 approved, 3 pending) and 10 Degree (8 approved, 2 pending)
  Department head (ICT): 1 TVET and 1 Degree evaluation
  Self: TVET (pending approval) and Degree (approved)
  Academic year 2026 - 2027, semester I
  Overall result is about 4.73 / 5 (Excellent), rank 1 in the Top 10

NOTES
The admin manages student logins under Programs & logins, and the checklists under Assessment criteria.
Reset the sample data with the admin's reset button on the dashboard (needs DEMO_RESET=true in the backend .env) or with "php artisan migrate:fresh --seed --seeder=DemoSeeder".
