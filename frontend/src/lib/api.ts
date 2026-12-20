const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";
export async function apiFetch<T>(path:string,init:RequestInit={}):Promise<T>{
 const response=await fetch(`${API_BASE_URL}${path}`,{...init,credentials:"include",headers:{"Content-Type":"application/json",...init.headers}});
 if(!response.ok){let message=`Request failed: ${response.status}`;try{const body=await response.json();message=body.message??body.error??message;}catch{const body=await response.text();if(body)message=body;}throw new Error(message);}
 if(response.status===204)return undefined as T;return response.json() as Promise<T>;
}