<?php

namespace App\Policies;

use App\Models\User;

class CrmPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('crm.view');
    }

    public function view(User $user, object $model): bool
    {
        return $user->can('crm.view') && ($user->hasRole(['admin', 'manager']) || $model->owner_id === $user->id);
    }

    public function create(User $user): bool
    {
        return $user->can('crm.manage');
    }

    public function update(User $user, object $model): bool
    {
        return $user->can('crm.manage') && ($user->hasRole(['admin', 'manager']) || $model->owner_id === $user->id);
    }

    public function delete(User $user, object $model): bool
    {
        return $user->hasRole(['admin', 'manager']);
    }
}
