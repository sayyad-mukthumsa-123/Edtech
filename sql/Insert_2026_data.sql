use placement_career_analytics;

SELECT COUNT(*) AS original_student_count FROM placement;

DESCRIBE placement;

CREATE TABLE placement_staging LIKE placement;

select * from placement_staging;

SELECT COUNT(*) AS staging_count FROM placement;

-- Check graduation year 
SELECT Graduation_Year, COUNT(*) FROM placement_staging GROUP BY Graduation_Year;

-- Check placement distribution 
SELECT Placement_Status, COUNT(*) FROM placement_staging GROUP BY Placement_Status;

-- Check duplicate student IDs
SELECT Student_ID, COUNT(*) FROM placement_staging GROUP BY Student_ID HAVING COUNT(*) > 1;

-- Check new IDs do not already exist in the master table 
SELECT s.Student_ID FROM placement_staging s INNER JOIN placement m ON s.Student_ID = m.Student_ID;

-- Check missing employer information
SELECT Placement_Status, COUNT(*) AS total_students, SUM(Company IS NULL) AS missing_company FROM placement_staging GROUP BY Placement_Status; 

-- First, check the original record count 
SELECT COUNT(*) AS before_count FROM placement;

-- Insert the new records
INSERT INTO placement (
    Student_ID,
    Gender,
    Branch,
    Graduation_Year,
    Class_10_Percentage,
    Class_12_Percentage,
    CGPA,
    Active_Backlogs,
    Internship,
    Projects,
    Certifications,
    Placement_Status,
    Company,
    Job_Role,
    Package_LPA,
    Placement_Type,
    Placement_Season,
    Location
)
SELECT
    Student_ID,
    Gender,
    Branch,
    Graduation_Year,
    Class_10_Percentage,
    Class_12_Percentage,
    CGPA,
    Active_Backlogs,
    Internship,
    Projects,
    Certifications,
    Placement_Status,
    Company,
    Job_Role,
    Package_LPA,
    Placement_Type,
    Placement_Season,
    Location
FROM placement_staging;

-- Verify the final record count
SELECT COUNT(*) AS total_students FROM placement;

-- Check whether both years are available
SELECT
    Graduation_Year,
    COUNT(*) AS total_students,
    SUM(Placement_Status = 'Placed') AS placed_students,
    SUM(Placement_Status = 'Not Placed') AS not_placed_students
FROM placement
GROUP BY Graduation_Year
ORDER BY Graduation_Year;

-- check the package values
SELECT
    Graduation_Year,
    AVG(CASE
        WHEN Placement_Status = 'Placed'
        THEN Package_LPA
    END) AS average_package
FROM placement
GROUP BY Graduation_Year;