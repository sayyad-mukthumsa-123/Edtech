CREATE DATABASE placement_career_analytics;
USE placement_career_analytics;
select * from placement;

-- No.of placed students
select count(student_id) as "No.of placed students" from placement where placement_status='Placed';

-- No.of Unplaced students
select count(student_id) as "No.of Unplaced students" from placement where placement_status!='Placed';

-- placement status vs students
select placement_status, count(*) as "No.of students" from placement group by placement_status;

-- placement rate
select placement_status, count(*) as placed_students, round( ( count(*) / (select count(*) from placement) *100 ) ,2) as placed_pct  from placement group by placement_status;

-- No.of placed students in each branch
select branch, count(*) as "Total students", SUM( CASE WHEN placement_status='Placed' THEN 1 ELSE 0 END) as "Placed students", sum(CASE when placement_status ="Not placed" THEN 1 ELSE 0 END) as "Unplaced students", round( ( SUM( CASE WHEN placement_status='Placed' THEN 1 ELSE 0 END) ) / count(*) *100 ,2) as "Placed_pct" from placement group by branch;



-- averages of 10th, 12th, CGPA 
SELECT Placement_Status, COUNT(*) AS students, ROUND(AVG(Class_10_Percentage), 2) AS average_class_10_percentage, ROUND(AVG(Class_12_Percentage), 2) AS average_class_12_percentage, ROUND(AVG(CGPA), 2) AS average_cgpa FROM placement GROUP BY Placement_Status;


-- Internship vs placed 
select internship, count(*) as "Total Students", SUM( CASE WHEN placement_status="Placed" THEN 1 ELSE 0 END ) as "Placed", round( SUM( CASE WHEN placement_status="Placed" THEN 1 ELSE 0 END ) / count(*) *100 ,2) as "Placed pct" from placement group by internship; 

-- Backlogs vs placed
select active_backlogs, count(*) as "Total students",  SUM( CASE WHEN placement_status="Placed" THEN 1 ELSE 0 END ) as "Placed",  round( SUM( CASE WHEN placement_status="Placed" THEN 1 ELSE 0 END ) / count(*) *100 ,2) as "Placed pct" from placement group by active_backlogs order by active_backlogs ; 

-- avg and highest package of placed students
select round(avg(package_lpa),2) as "Average package", max(package_lpa) as "Highest Package" from placement where placement_status="Placed";

-- company vs placed students
select company, count(*) as placed_students from placement where placement_status="Placed" group by company order by placed_students DESC;

-- Job role vs placed students
select job_role, count(*) as placed_students from placement where placement_status="Placed" group by job_role order by placed_students DESC;

-- Graduation year vs placed students
select graduation_year, count(*) as total_students, SUM( CASE WHEN placement_status="Placed" THEN 1 ELSE 0 END ) as placed_students, SUM( CASE WHEN placement_status="Not Placed" THEN 1 ELSE 0 END ) as unplaced_students, round( SUM( CASE WHEN placement_status="Placed" THEN 1 ELSE 0 END ) / count(*) *100 ,2) as placed_pct from placement group by graduation_year order by graduation_year;

-- location vs placed students
select location, count(*) as total_students from placement where placement_status="Placed" group by location order by total_students DESC; 


-- Internship placement gap  ( (Placed + Internship rate) - (Placed + No internship rate) )
SELECT
    ROUND(
        100.0 * SUM(CASE
            WHEN internship = 'Yes'
             AND placement_status = 'Placed'
            THEN 1 ELSE 0
        END)
        / NULLIF(SUM(CASE
            WHEN internship = 'Yes'
            THEN 1 ELSE 0
        END), 0),
        2
    )
    -
    ROUND(
        100.0 * SUM(CASE
            WHEN internship = 'No'
             AND placement_status = 'Placed'
            THEN 1 ELSE 0
        END)
        / NULLIF(SUM(CASE
            WHEN internship = 'No'
            THEN 1 ELSE 0
        END), 0),
        2
    ) AS `Internship Placement Gap`
FROM placement;