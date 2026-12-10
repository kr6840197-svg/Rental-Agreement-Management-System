# RentEase – Rental Agreement Management System

RentEase is a web-based platform that simplifies rental management for property owners and tenants.

## Features
- Property and tenant management
- Digital rental agreement creation
- Rent payment tracking
- Owner and tenant dashboards
- Owner login with Supabase Auth
- Organized rental records

## Technologies Used
- HTML, CSS, JavaScript
- Supabase (database + Auth)
- GitHub, Vercel

## Project Modules
- **Member 1:** Frontend Homepage
- **Member 2:** Owner Dashboard (login required)
- **Member 3:** Agreement Management (login required)
- **Member 4:** Tenant Dashboard (public for tenants)

## Owner Login (Supabase Auth)
- Page: `login.html`
- Protected: `owner.html`, `agreement.html`
- Demo owners (separate tenant data each):
  - Owner 1: `owner1@rentease.demo` / `Owner1Pass!`
    - Tenants: Aarav Mehta, Nisha Patel
  - Owner 2: `owner2@rentease.demo` / `Owner2Pass!`
    - Tenants: Kabir Singh, Ananya Rao
- Tenants use `tenant.html` with their email (no owner password)
- Database: each owner only sees agreements tagged with their Auth user id

## How to Run
1. Clone this repository
2. Open with Live Server / static server
3. Start at `index.html` → Owner Login or Tenant

## Team Project
Developed collaboratively using GitHub branches and pull requests.
