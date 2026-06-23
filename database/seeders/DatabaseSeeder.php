<?php

namespace Database\Seeders;

use App\Models\Company;
use App\Models\Contact;
use App\Models\Deal;
use App\Models\Lead;
use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        collect(['crm.view', 'crm.manage', 'crm.admin'])
            ->each(fn (string $name) => Permission::findOrCreate($name));

        $adminRole = Role::findOrCreate('admin')->syncPermissions(['crm.view', 'crm.manage', 'crm.admin']);
        $managerRole = Role::findOrCreate('manager')->syncPermissions(['crm.view', 'crm.manage']);
        $salesRole = Role::findOrCreate('sales')->syncPermissions(['crm.view', 'crm.manage']);

        $admin = User::factory()->create(['name' => 'Admin User', 'email' => 'admin@example.com', 'password' => 'password']);
        $manager = User::factory()->create(['name' => 'Maya Manager', 'email' => 'manager@example.com', 'password' => 'password']);
        $sales = User::factory()->create(['name' => 'Sam Sales', 'email' => 'sales@example.com', 'password' => 'password']);

        $admin->assignRole($adminRole);
        $manager->assignRole($managerRole);
        $sales->assignRole($salesRole);

        $companies = collect([
            ['name' => 'Northstar Labs', 'domain' => 'northstar.test', 'industry' => 'SaaS'],
            ['name' => 'Atlas Supply Co', 'domain' => 'atlas.test', 'industry' => 'Logistics'],
            ['name' => 'Verdant Health', 'domain' => 'verdant.test', 'industry' => 'Healthcare'],
        ])->map(fn (array $data) => Company::create($data + ['owner_id' => $manager->id]));

        collect([
            ['Avery', 'Stone', 'avery@northstar.test', 'webinar', 'new', 72, 18000],
            ['Jordan', 'Lee', 'jordan@atlas.test', 'referral', 'contacted', 64, 24000],
            ['Priya', 'Nair', 'priya@verdant.test', 'website', 'qualified', 88, 42000],
            ['Miles', 'Carter', 'miles@northstar.test', 'outbound', 'proposal', 79, 31000],
        ])->each(function (array $row, int $index) use ($companies, $sales): void {
            Lead::create([
                'company_id' => $companies[$index % $companies->count()]->id,
                'owner_id' => $sales->id,
                'first_name' => $row[0],
                'last_name' => $row[1],
                'email' => $row[2],
                'phone' => '+1 555 010'.($index + 1),
                'source' => $row[3],
                'status' => $row[4],
                'score' => $row[5],
                'estimated_value' => $row[6],
            ]);
        });

        Lead::all()->take(3)->each(function (Lead $lead) use ($sales): void {
            Contact::create([
                'lead_id' => $lead->id,
                'company_id' => $lead->company_id,
                'owner_id' => $sales->id,
                'first_name' => $lead->first_name,
                'last_name' => $lead->last_name,
                'email' => $lead->email,
                'phone' => $lead->phone,
                'title' => 'Buying Committee',
            ]);
        });

        collect([
            ['Northstar expansion', 'prospect', 18000, 25],
            ['Atlas annual contract', 'qualified', 24000, 45],
            ['Verdant rollout', 'proposal', 42000, 70],
            ['Northstar enterprise', 'negotiation', 61000, 82],
        ])->each(function (array $row, int $index) use ($companies, $sales): void {
            Deal::create([
                'company_id' => $companies[$index % $companies->count()]->id,
                'owner_id' => $sales->id,
                'name' => $row[0],
                'stage' => $row[1],
                'value' => $row[2],
                'probability' => $row[3],
                'expected_close_date' => now()->addDays(20 + ($index * 12)),
            ]);
        });
    }
}
