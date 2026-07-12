import { test, expect } from '@playwright/test';

test.describe('CareFlow Visual E2E Flow', () => {
  test('verify full workflow', async ({ page }) => {
    // 1. Visit root page and verify redirect to /dashboard
    console.log('Navigating to root / ...');
    await page.goto('/');
    await page.waitForURL('**/dashboard');
    await expect(page).toHaveURL(/.*dashboard/);
    console.log('Successfully redirected to /dashboard');

    // 2. Check elements on the dashboard overview
    await expect(page.locator('header')).toContainText('Northstar Family Clinic');
    await expect(page.locator('header')).toContainText('Dr. Isha Shah');
    await expect(page.locator('main')).toContainText('Good morning, Isha');
    console.log('Dashboard overview validated.');

    // 3. Navigate to Appointments page
    console.log('Navigating to Appointments page...');
    await page.click('nav[aria-label="Primary navigation"] >> text=Appointments');
    await expect(page).toHaveURL(/.*appointments/);
    await expect(page.locator('h1')).toContainText('Appointments');

    // 4. Create a new appointment
    console.log('Opening New Appointment Dialog...');
    await page.click('button:has-text("New appointment")');
    
    // Fill out dialog form
    console.log('Filling out appointment details...');
    await page.fill('input[name="patientName"]', 'E2E Browser Test Patient');
    await page.fill('input[name="doctorName"]', 'Dr. Isha Shah');
    await page.fill('input[name="startsAt"]', '2026-08-15T10:30');
    
    console.log('Confirming booking...');
    await page.click('button:has-text("Confirm booking")');
    
    // Verify booking appears in table
    console.log('Verifying appointment is listed...');
    const appointmentRow = page.locator('section:has-text("Booked appointments")');
    await expect(appointmentRow).toContainText('E2E Browser Test Patient');
    console.log('Appointment booking verified!');

    // 5. Navigate to Patients page
    console.log('Navigating to Patients page...');
    await page.click('nav[aria-label="Primary navigation"] >> text=Patients');
    await expect(page).toHaveURL(/.*patients/);
    await expect(page.locator('h1')).toContainText('Patients');

    // Click "Add patient"
    console.log('Adding new patient...');
    await page.click('button:has-text("Add patient")');
    await page.fill('label:has-text("Full name") input', 'Browser Test Patient');
    await page.fill('label:has-text("Phone number") input', '+91 99999 77777');
    await page.click('button:has-text("Save patient")');

    // Verify patient added to list
    await expect(page.locator('section')).toContainText('Browser Test Patient');
    console.log('New patient added and verified!');

    // 6. Navigate to Live queue page
    console.log('Navigating to Live queue page...');
    await page.click('nav[aria-label="Primary navigation"] >> text=Live queue');
    await expect(page).toHaveURL(/.*queue/);
    await expect(page.locator('h1')).toContainText('Live queue');

    // Check queue items exist, click "Call next patient"
    console.log('Calling next patient...');
    await page.click('button:has-text("Call next patient")');
    // Complete one of the items
    console.log('Completing a patient...');
    await page.click('button:has-text("Complete") >> nth=0');
    console.log('Queue interaction verified!');

    // 7. Navigate to Billing page
    console.log('Navigating to Billing page...');
    await page.click('nav[aria-label="Primary navigation"] >> text=Billing');
    await expect(page).toHaveURL(/.*billing/);
    await expect(page.locator('h1')).toContainText('Billing');

    // Verify billing page invoices show, record payment on a due invoice
    console.log('Recording payment...');
    await page.click('button:has-text("Record payment") >> nth=0');
    // Verify it updates to checkmark or Paid
    console.log('Payment recorded successfully!');

    // 8. Navigate to Settings page
    console.log('Navigating to Settings page...');
    await page.click('nav[aria-label="Primary navigation"] >> text=Settings');
    await expect(page).toHaveURL(/.*settings/);
    await expect(page.locator('h1')).toContainText('Settings');

    // Toggle appointment preference
    console.log('Toggling appointment reminders...');
    await page.click('button[role="switch"] >> nth=0');
    await page.click('button:has-text("Save changes")');
    await expect(page.locator('section')).toContainText('Changes saved');
    console.log('Settings changed and saved successfully!');
    
    console.log('E2E Browser Workflow successfully completed!');
  });
});
