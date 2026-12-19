
import { notFound } from "next/navigation";
import CatalogProductList from "@/components/catalog-product-list";
import type { Department } from "@/lib/catalog";

type Props = {
  params: Promise<{
    department: string;
    gender: string;
  }>;
};

export default async function GenderProductsPage({ params }: Props) {
  const { department, gender } = await params;

  const departments: Record<string, Department> = {
    ropa: "Ropa",
    calzado: "Calzado",
  };

  const selectedDepartment = departments[department];
  const selectedGender = gender.toLowerCase();

  if (
    !selectedDepartment ||
    !["hombre", "mujer"].includes(selectedGender)
  ) {
    notFound();
  }

  const genderLabel =
    selectedGender === "hombre" ? "HOMBRE" : "MUJER";

  return (
    <CatalogProductList
      department={selectedDepartment}
      gender={genderLabel}
      title={`${selectedDepartment.toUpperCase()} ${genderLabel}`}
      description="Encuentra tus próximos favoritos en Offi Store."
    />
  );
}
