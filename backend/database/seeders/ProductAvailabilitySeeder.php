<?php

namespace Database\Seeders;

use App\Models\Platform;
use App\Models\Product;
use App\Models\Region;
use Illuminate\Database\Seeder;

class ProductAvailabilitySeeder extends Seeder
{
    public function run(): void
    {
        // These mappings are illustrative demo data, not verified licence rights.
        $availability = [
            'PlayStation 5' => [
                'platforms' => ['PlayStation'],
                'regions' => ['Global', 'Europe', 'Asia'],
            ],
            'Cyberpunk 2077' => [
                'platforms' => ['PC', 'PlayStation', 'Xbox'],
                'regions' => ['Global', 'Europe', 'North America'],
            ],
            'Red Dead Redemption 2' => [
                'platforms' => ['PC', 'PlayStation', 'Xbox'],
                'regions' => ['Global', 'Europe', 'North America'],
            ],
            'Elden Ring' => [
                'platforms' => ['PC', 'PlayStation', 'Xbox'],
                'regions' => ['Global', 'Europe', 'Asia'],
            ],
            'Grand Theft Auto V' => [
                'platforms' => ['PC', 'PlayStation', 'Xbox'],
                'regions' => ['Global', 'North America', 'South America'],
            ],
            'Minecraft Java Edition' => [
                'platforms' => ['PC'],
                'regions' => ['Global', 'Europe', 'Asia'],
            ],
            'The Witcher 3' => [
                'platforms' => ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch'],
                'regions' => ['Global', 'Europe', 'Asia', 'North America', 'South America'],
            ],
        ];

        foreach ($availability as $productName => $data) {
            $product = Product::where('name', $productName)->first();

            if (!$product) {
                continue;
            }

            $platformIds = Platform::whereIn('name', $data['platforms'])
                ->pluck('id')
                ->all();

            $regionIds = Region::whereIn('name', $data['regions'])
                ->pluck('id')
                ->all();

            $product->platforms()->sync($platformIds);
            $product->regions()->sync($regionIds);
        }
    }
}
