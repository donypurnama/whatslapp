import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function getDashboardAccess() {
  const session = await auth();

  if (!session?.user?.id) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      memberships: {
        where: {
          account: {
            status: "ACTIVE",
          },
        },
        select: {
          id: true,
          role: true,
          account: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      },
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  if (user.role === "SUPER_ADMIN") {
    return {
      user,
      isSuperAdmin: true,
      memberships: user.memberships,
    };
  }

  if (user.memberships.length === 0) {
    return null;
  }

  return {
    user,
    isSuperAdmin: false,
    memberships: user.memberships,
  };
}

export async function requireSuperAdmin() {
  const access = await getDashboardAccess();

  if (!access || !access.isSuperAdmin) {
    throw new Error("FORBIDDEN");
  }

  return access;
}
