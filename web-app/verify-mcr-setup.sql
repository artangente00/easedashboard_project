-- Verification queries for MCR Command Center setup
-- Run these queries in your database to verify the setup

-- 1. Check if any clients have MCR_STATE_FILING service
SELECT 
  c.id as client_id,
  c.name as client_name,
  caas.service_key,
  caas.category
FROM clients c
JOIN client_ala_carte_services caas ON c.id = caas.client_id
WHERE caas.service_key = 'MCR_STATE_FILING'
ORDER BY c.name;

-- 2. Count clients with MCR service
SELECT COUNT(*) as clients_with_mcr_service
FROM client_ala_carte_services
WHERE service_key = 'MCR_STATE_FILING';

-- 3. Check for existing MCR periods (current year/quarter)
-- Replace 2024 and 'Q4' with current year and quarter
SELECT 
  c.name as client_name,
  mp.year,
  mp.quarter,
  mp.due_date,
  COUNT(mf.id) as filing_count
FROM mcr_periods mp
JOIN clients c ON mp.client_id = c.id
LEFT JOIN mcr_filings mf ON mp.id = mf.period_id
WHERE mp.year = EXTRACT(YEAR FROM CURRENT_DATE)
  AND mp.quarter = CASE 
    WHEN EXTRACT(MONTH FROM CURRENT_DATE) <= 3 THEN 'Q1'
    WHEN EXTRACT(MONTH FROM CURRENT_DATE) <= 6 THEN 'Q2'
    WHEN EXTRACT(MONTH FROM CURRENT_DATE) <= 9 THEN 'Q3'
    ELSE 'Q4'
  END
GROUP BY c.name, mp.year, mp.quarter, mp.due_date
ORDER BY c.name;

-- 4. Check for MCR filings with their statuses
SELECT 
  c.name as client_name,
  mf.state_code,
  mf.status,
  mf.due_date,
  mf.is_late,
  mf.filed_date
FROM mcr_filings mf
JOIN clients c ON mf.client_id = c.id
JOIN mcr_periods mp ON mf.period_id = mp.id
WHERE mp.year = EXTRACT(YEAR FROM CURRENT_DATE)
  AND mp.quarter = CASE 
    WHEN EXTRACT(MONTH FROM CURRENT_DATE) <= 3 THEN 'Q1'
    WHEN EXTRACT(MONTH FROM CURRENT_DATE) <= 6 THEN 'Q2'
    WHEN EXTRACT(MONTH FROM CURRENT_DATE) <= 9 THEN 'Q3'
    ELSE 'Q4'
  END
ORDER BY c.name, mf.state_code;

-- 5. Check for clients with MCR service but no periods yet
SELECT 
  c.id,
  c.name
FROM clients c
JOIN client_ala_carte_services caas ON c.id = caas.client_id
WHERE caas.service_key = 'MCR_STATE_FILING'
  AND NOT EXISTS (
    SELECT 1 FROM mcr_periods mp 
    WHERE mp.client_id = c.id
  )
ORDER BY c.name;




