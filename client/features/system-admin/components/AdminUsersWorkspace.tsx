'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useSession } from '@/lib/auth-client';
import { formatDate, formatEnum } from '@/lib/utils';
import type { PaginationMeta } from '@/types/api.types';
import type { Role, UserStatus } from '@/types/auth.types';
import {
  createDepartmentHead,
  listAdminUsers,
  updateAdminUserStatus,
} from '../api/system-admin.api';
import {
  createDepartmentHeadSchema,
  type CreateDepartmentHeadFormValues,
} from '../schemas/system-admin.schema';
import type {
  AdminUserListItem,
  CreateDepartmentHeadResult,
} from '../types/system-admin.types';

const ROLE_OPTIONS = [
  { value: '', label: 'All Roles' },
  { value: 'DEPARTMENT_HEAD', label: 'Department Head' },
  { value: 'STUDENT', label: 'Student' },
  { value: 'MENTOR', label: 'Academic Mentor' },
  { value: 'COMPANY_REP', label: 'Company Representative' },
  { value: 'SUPERVISOR', label: 'Workplace Supervisor' },
  { value: 'DEFENSE_COMMITTEE', label: 'Defense Committee' },
  { value: 'SYSTEM_ADMIN', label: 'System Admin' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING_PASSWORD_CHANGE', label: 'Pending Password Change' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export function AdminUsersWorkspace() {
  const { data: session } = useSession();
  const currentUserId = (session?.user as { id?: string } | undefined)?.id;

  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState<'' | Role>('');
  const [statusFilter, setStatusFilter] = useState<'' | UserStatus>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [provisionedResult, setProvisionedResult] =
    useState<CreateDepartmentHeadResult | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateDepartmentHeadFormValues>({
    resolver: zodResolver(createDepartmentHeadSchema),
    defaultValues: {
      firstName: '',
      middleName: '',
      lastName: '',
      email: '',
      identifier: '',
      phoneNumber: '',
    },
  });

  const refreshUsers = useCallback(
    async (targetPage: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await listAdminUsers({
          page: targetPage,
          limit: 20,
          role: roleFilter || undefined,
          status: statusFilter || undefined,
          search: search.trim() || undefined,
        });
        setUsers(res.data);
        setPagination(res.pagination);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load users.');
      } finally {
        setIsLoading(false);
      }
    },
    [roleFilter, statusFilter, search]
  );

  useEffect(() => {
    let active = true;
    listAdminUsers({
      page,
      limit: 20,
      role: roleFilter || undefined,
      status: statusFilter || undefined,
      search: search.trim() || undefined,
    })
      .then((res) => {
        if (active) {
          setUsers(res.data);
          setPagination(res.pagination);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load users.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, roleFilter, statusFilter, search]);

  const onCreateDepartmentHead = async (
    values: CreateDepartmentHeadFormValues
  ) => {
    setCreateError(null);
    setProvisionedResult(null);
    try {
      const res = await createDepartmentHead({
        firstName: values.firstName,
        middleName: values.middleName,
        lastName: values.lastName,
        email: values.email.toLowerCase(),
        identifier: values.identifier,
        phoneNumber: values.phoneNumber ? values.phoneNumber : null,
      });
      setProvisionedResult(res.data);
      reset();
      await refreshUsers(1);
      setPage(1);
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : 'Unable to provision Department Head account.'
      );
    }
  };

  const handleToggleStatus = async (user: AdminUserListItem) => {
    const nextStatus = user.status === 'INACTIVE' ? 'ACTIVE' : 'INACTIVE';
    setUpdatingUserId(user.id);
    setActionMessage(null);
    setError(null);
    try {
      await updateAdminUserStatus(user.id, nextStatus);
      setActionMessage(
        `${user.name} has been ${nextStatus === 'ACTIVE' ? 'activated' : 'deactivated'}.`
      );
      await refreshUsers(page);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update user status.'
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <RoleGuard allowedRoles={['SYSTEM_ADMIN']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Users &amp; Access Oversight
            </h1>
            <p className="text-sm text-muted-foreground">
              Provision Department Head accounts and manage cross-portal account
              statuses.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setShowCreateForm((prev) => !prev);
              setCreateError(null);
            }}
          >
            {showCreateForm ? 'Close Form' : 'Provision Department Head'}
          </Button>
        </div>

        {provisionedResult && (
          <Alert
            variant="success"
            title="Department Head provisioned successfully"
          >
            <div className="space-y-1">
              <p>
                <strong>{provisionedResult.user.name}</strong> (
                {provisionedResult.user.email}) has been created with{' '}
                <code>PENDING_PASSWORD_CHANGE</code> status.
              </p>
              <p>
                One-time temporary password:{' '}
                <code className="rounded bg-background px-2 py-0.5 font-mono font-semibold text-foreground">
                  {provisionedResult.temporaryPassword}
                </code>
              </p>
            </div>
          </Alert>
        )}

        {showCreateForm && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                Provision Department Head Account
              </CardTitle>
              <CardDescription>
                Creates a Department Head account with a temporary password and
                mandatory first-login password setup.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSubmit(onCreateDepartmentHead)}
                noValidate
                className="space-y-4"
              >
                {createError && (
                  <Alert variant="error" title="Provisioning failed">
                    {createError}
                  </Alert>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="First Name"
                    required
                    error={errors.firstName?.message}
                    {...register('firstName')}
                  />
                  <Input
                    label="Middle Name"
                    required
                    error={errors.middleName?.message}
                    {...register('middleName')}
                  />
                  <Input
                    label="Last Name"
                    required
                    error={errors.lastName?.message}
                    {...register('lastName')}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Email Address"
                    type="email"
                    required
                    placeholder="head.se@example.com"
                    error={errors.email?.message}
                    {...register('email')}
                  />
                  <Input
                    label="Staff Identifier"
                    required
                    placeholder="DBU-DH-001"
                    error={errors.identifier?.message}
                    {...register('identifier')}
                  />
                  <Input
                    label="Phone Number"
                    placeholder="+2519..."
                    error={errors.phoneNumber?.message}
                    {...register('phoneNumber')}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isSubmitting}
                  >
                    Create Department Head
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <Card>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <Input
              label="Search"
              placeholder="Name, email, or identifier..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Role"
              value={roleFilter}
              options={ROLE_OPTIONS}
              onChange={(e) => {
                setRoleFilter(e.target.value as '' | Role);
                setPage(1);
              }}
            />
            <Select
              label="Account Status"
              value={statusFilter}
              options={STATUS_OPTIONS}
              onChange={(e) => {
                setStatusFilter(e.target.value as '' | UserStatus);
                setPage(1);
              }}
            />
          </CardContent>
        </Card>

        {actionMessage && (
          <Alert variant="success" title="Account updated">
            {actionMessage}
          </Alert>
        )}
        {error && (
          <Alert variant="error" title="Error">
            {error}
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">User Directory</CardTitle>
            <CardDescription>
              {pagination
                ? `Showing ${users.length} of ${pagination.totalItems} account(s).`
                : 'All SEIMS user accounts.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <PageLoader message="Loading user directory..." />
            ) : users.length === 0 ? (
              <EmptyState
                title="No users match your filters"
                description="Try clearing the search or filter criteria."
              />
            ) : (
              <div className="space-y-4">
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">User</th>
                        <th className="px-4 py-3 font-medium">Identifier</th>
                        <th className="px-4 py-3 font-medium">Role</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Created</th>
                        <th className="px-4 py-3 font-medium text-right">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {users.map((user) => {
                        const isSelf = user.id === currentUserId;
                        const isInactive = user.status === 'INACTIVE';
                        return (
                          <tr key={user.id} className="hover:bg-muted/30">
                            <td className="px-4 py-3">
                              <p className="font-medium text-foreground">
                                {user.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {user.email}
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                              {user.identifier}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <Badge variant="primary">
                                {formatEnum(user.role)}
                              </Badge>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <Badge
                                variant={
                                  user.status === 'ACTIVE'
                                    ? 'success'
                                    : user.status === 'PENDING_PASSWORD_CHANGE'
                                      ? 'warning'
                                      : 'destructive'
                                }
                              >
                                {formatEnum(user.status)}
                              </Badge>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                              {formatDate(user.createdAt)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              <Button
                                type="button"
                                size="sm"
                                variant={isInactive ? 'outline' : 'destructive'}
                                disabled={isSelf || updatingUserId === user.id}
                                isLoading={updatingUserId === user.id}
                                onClick={() => void handleToggleStatus(user)}
                              >
                                {isSelf
                                  ? 'Current Admin'
                                  : isInactive
                                    ? 'Activate'
                                    : 'Deactivate'}
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {pagination && pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-muted-foreground">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasPrevPage}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasNextPage}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
