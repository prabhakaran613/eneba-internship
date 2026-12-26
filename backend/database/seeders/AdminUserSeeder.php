<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        // Never create a predictable default administrator in production.
        if (!app()->environment(['local', 'testing'])) {
            return;
        }

        $email = env('ADMIN_EMAIL', 'admin@example.com');
        $password = env('ADMIN_PASSWORD', 'ChangeMe123!');
        $name = env('ADMIN_NAME', 'Marketplace Administrator');

        if (strlen($password) < 12) {
            throw new RuntimeException('ADMIN_PASSWORD must contain at least 12 characters.');
        }

        $admin = User::firstOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => Hash::make($password),
                'is_admin' => true,
            ]
        );

        // Promote an existing account without resetting its password on every seed run.
        if (!$admin->is_admin) {
            $admin->forceFill(['is_admin' => true])->save();
        }
    }
}
