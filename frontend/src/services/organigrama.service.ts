import apiClient from './apiClient';

export interface OrgEmployee {
    id: string;
    nombre: string;
    puesto: string;
    foto: string | null;
}

export interface StructuralNode {
    id: string;
    nombre: string;
    tipo: 'SEDE' | 'DEPARTAMENTO' | string;
    empleados: OrgEmployee[];
    children: StructuralNode[];
}

const organigramaService = {
    getStructuralTree: async (): Promise<StructuralNode[]> => {
        const response = await apiClient.get('/api/rrhh/organigrama/structural_tree/');
        return response.data;
    }
};

export default organigramaService;
