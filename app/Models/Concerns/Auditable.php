<?php

namespace App\Models\Concerns;

use App\Models\AuditLog;

trait Auditable
{
    public static function bootAuditable(): void
    {
        static::created(fn ($m) => static::writeAudit($m, 'created', null, static::auditAttrs($m->getAttributes())));

        static::updated(function ($m) {
            $new = static::auditAttrs($m->getChanges());
            if (! $new) {
                return;
            }
            $old = collect($new)->map(fn ($v, $k) => $m->getOriginal($k))->all();
            static::writeAudit($m, 'updated', $old, $new);
        });

        // soft delete juga memicu event ini
        static::deleted(fn ($m) => static::writeAudit($m, 'deleted', static::auditAttrs($m->getAttributes()), null));
    }

    protected static function auditAttrs(array $attrs): array
    {
        return collect($attrs)->except(['created_at', 'updated_at', 'deleted_at'])->all();
    }

    protected static function writeAudit($model, string $action, ?array $old, ?array $new): void
    {
        AuditLog::create([
            'user_id'        => auth()->id(),
            'action'         => $action,
            'auditable_type' => $model::class,
            'auditable_id'   => $model->getKey(),
            'old_values'     => $old,
            'new_values'     => $new,
        ]);
    }
}
