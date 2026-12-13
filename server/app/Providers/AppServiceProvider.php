<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }
    private function refreshLighthouseCache(): void
    {
        $cache = config('lighthouse.schema_cache.path');
        if (! is_file($cache)) {
            return;
        }
        $newest = 0;
        $files = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator(dirname(config('lighthouse.schema_path')))
        );
        foreach ($files as $file) {
            if ($file->getExtension() === 'graphql') {
                $newest = max($newest, $file->getMTime());
            }
        }

        if ($newest > filemtime($cache)) {
            unlink($cache);
        }
    }
    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (app()->environment('local')) {
            $count = 0;
            $dbTime = 0;

            DB::listen(function ($q) use (&$count, &$dbTime) {
                $count++;
                $dbTime += $q->time;
                logger(sprintf('%.0f ms  %s', $q->time, $q->sql));
            });

            app()->terminating(function () use (&$count, &$dbTime) {
                $total = defined('LARAVEL_START') ? (microtime(true) - LARAVEL_START) * 1000 : 0;
                logger(sprintf(
                    '%s | %d queries, db %.0f ms, total %.0f ms',
                    request()->input('operationName') ?? request()->path(),
                    $count,
                    $dbTime,
                    $total
                ));
            });
        }
    }
}
