export default function Navbar(){
    return(
        <div className="navbar border-b border-base-300 items-center">
            <div>
                <img src="/percy-build-diff-summary/logo.svg" width={100} alt="Percy Logo"/>
            </div>
            <div className="m-auto">
                <h1 className="m-auto text-2xl font-bold">Build Summary</h1>
            </div>
        </div>
    )
}