<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the marketplace in dependency order.
     */
    public function run(): void
    {
        $this->call([
            MarketplaceFilterSeeder::class,
            ProductSeeder::class,
            ProductAvailabilitySeeder::class,
            AdminUserSeeder::class,
        ]);

        // Demo credentials must never be created in a production environment.
        if (app()->environment(['local', 'testing'])) {
            User::firstOrCreate(
                ['email' => 'test@example.com'],
                [
                    'name' => 'Test Customer',
                    'password' => 'password',
                    'is_admin' => false,
                ]
            );
        }
    }
}
