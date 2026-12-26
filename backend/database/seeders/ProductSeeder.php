<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Seed the demonstration catalogue.
     * Image paths are relative to the React public directory.
     */
    public function run(): void
    {
        $products = [
            [
                'name' => 'PlayStation 5',
                'description' => 'PlayStation 5 console. Demonstration catalogue listing.',
                'price' => 499.99,
                'image' => 'products/ps5.jpg',
                'category' => 'Gaming',
                'stock' => 10,
            ],
            [
                'name' => 'Cyberpunk 2077',
                'description' => 'Open-world action role-playing game set in Night City.',
                'price' => 18.49,
                'image' => 'products/cyberpunk.jpg',
                'category' => 'Action',
                'stock' => 25,
            ],
            [
                'name' => 'Red Dead Redemption 2',
                'description' => 'Open-world action-adventure game.',
                'price' => 19.99,
                'image' => 'products/rdr2.jpg',
                'category' => 'Adventure',
                'stock' => 20,
            ],
            [
                'name' => 'Elden Ring',
                'description' => 'Fantasy action role-playing game.',
                'price' => 29.99,
                'image' => 'products/elden-ring.jpg',
                'category' => 'Adventure',
                'stock' => 18,
            ],
            [
                'name' => 'Grand Theft Auto V',
                'description' => 'Open-world action-adventure game.',
                'price' => 12.49,
                'image' => 'products/gta5.jpg',
                'category' => 'Action',
                'stock' => 30,
            ],
            [
                'name' => 'Minecraft Java Edition',
                'description' => 'Sandbox game focused on building and exploration.',
                'price' => 15.99,
                'image' => 'products/minecraft.jpg',
                'category' => 'Adventure',
                'stock' => 35,
            ],
            [
                'name' => 'The Witcher 3',
                'description' => 'Fantasy action role-playing game.',
                'price' => 8.99,
                'image' => 'products/witcher3.jpg',
                'category' => 'RPG',
                'stock' => 22,
            ],
        ];

        foreach ($products as $product) {
            Product::updateOrCreate(
                ['name' => $product['name']],
                $product
            );
        }
    }
}
