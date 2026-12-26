<?php

namespace Database\Seeders;

use App\Models\Platform;
use App\Models\Region;
use Illuminate\Database\Seeder;

class MarketplaceFilterSeeder extends Seeder
{
    public function run(): void
    {
        $platforms = [
            'PC',
            'PlayStation',
            'Xbox',
            'Nintendo Switch',
        ];

        $regions = [
            'Global',
            'Europe',
            'North America',
            'South America',
            'Asia',
        ];

        foreach ($platforms as $platform) {
            Platform::firstOrCreate(['name' => $platform]);
        }

        foreach ($regions as $region) {
            Region::firstOrCreate(['name' => $region]);
        }
    }
}