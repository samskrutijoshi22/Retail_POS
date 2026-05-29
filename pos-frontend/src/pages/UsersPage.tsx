import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Users, UserX } from 'lucide-react';
import { authApi } from '@/api/auth.api';
import { Badge, Card, Skeleton, EmptyState } from '@/components/ui';
import { User } from '@/types';
import toast from 'react-hot-toast';

export const UsersPage: React.FC = () => {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn:  authApi.getAllUsers,
    staleTime: 60_000,
  });

  const deactivateMutation = useMutation({
    mutationFn: authApi.deactivateUser,
    onSuccess: () => {
      toast.success('User deactivated.');
      qc.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const users = data?.data ?? [];

  const roleVariant = (role: User['role']) =>
    role === 'admin' ? 'danger' : role === 'manager' ? 'warning' : 'info';

  return (
    <div className="h-full flex flex-col p-6 gap-5 overflow-auto">
      <div>
        <h1 className="text-white text-xl font-bold">Users</h1>
        <p className="text-surface-400 text-sm">{data?.count ?? 0} registered users</p>
      </div>

      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-700 bg-surface-900/50">
                {['Name', 'Email', 'Role', 'Status', 'Joined', ''].map((h) => (
                  <th
                    key={h}
                    className="text-left text-surface-400 font-medium px-4 py-3 text-xs uppercase"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-700">
              {isLoading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                : users.map((user) => (
                    <motion.tr
                      key={user._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-surface-700/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-white font-medium">{user.name}</td>
                      <td className="px-4 py-3 text-surface-400">{user.email}</td>
                      <td className="px-4 py-3">
                        <Badge variant={roleVariant(user.role)} className="capitalize">
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={user.isActive ? 'success' : 'danger'}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-surface-400 text-xs">
                        {new Date(user.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-3">
                        {user.isActive && (
                          <button
                            onClick={() => {
                              if (confirm(`Deactivate "${user.name}"?`)) {
                                deactivateMutation.mutate(user._id);
                              }
                            }}
                            className="text-surface-400 hover:text-red-400 transition-colors"
                            title="Deactivate user"
                          >
                            <UserX size={15} />
                          </button>
                        )}
                      </td>
                    </motion.tr>
                  ))}
            </tbody>
          </table>

          {!isLoading && users.length === 0 && (
            <EmptyState
              icon={<Users size={40} />}
              title="No users found"
              subtitle="Registered users will appear here"
            />
          )}
        </div>
      </Card>
    </div>
  );
};